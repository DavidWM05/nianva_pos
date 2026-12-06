<?php

namespace App\Modules\CuentasCobrar\Http\Controllers;

use App\Aplicacion\CuentasCobrar\AnularCuenta;
use App\Aplicacion\CuentasCobrar\RegistrarAbono;
use App\Aplicacion\Reportes\ExportarReporteCsv;
use App\Aplicacion\Reportes\ObtenerReporteCuentasCobrar;
use App\Aplicacion\Sesion\TerminalDeSesion;
use App\Http\Controllers\Controller;
use App\Modules\Crm\Models\Cliente;
use App\Modules\CuentasCobrar\Http\Requests\RegistrarAbonoRequest;
use App\Modules\CuentasCobrar\Http\Resources\AbonoCuentaResource;
use App\Modules\CuentasCobrar\Http\Resources\CreditoClienteResource;
use App\Modules\CuentasCobrar\Http\Resources\CuentaCobrarResource;
use App\Modules\CuentasCobrar\Models\CuentaCobrar;
use App\Modules\CuentasCobrar\Services\CuentasCobrarService;
use App\Modules\Nucleo\Dtos\ConsultarReporteTenantDto;
use App\Modules\Nucleo\Http\Requests\ConsultarReporteTenantRequest;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Services\Planes;
use App\Modules\Nucleo\Support\DecimalApi;
use App\Modules\Nucleo\Support\Listado;
use Dedoc\Scramble\Attributes\QueryParameter;
use Dedoc\Scramble\Attributes\Response;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

/**
 * CRUD de cuentas por cobrar.
 *
 * store() NO existe aqui -- las CxC se crean orquestadas desde el flujo
 * de venta cuando tipo_pago = 'credito'.
 */
class CuentaCobrarController extends Controller
{
    private const CAMPOS_ORDENABLES = ['id', 'monto_total', 'saldo_pendiente', 'fecha_vencimiento', 'created_at'];

    public function creditoCliente(Cliente $cliente, CuentasCobrarService $cuentas): CreditoClienteResource
    {
        return new CreditoClienteResource($cliente, $cuentas->situacionDeCredito($cliente));
    }

    #[QueryParameter('page', type: 'integer', description: 'Pagina solicitada.')]
    #[QueryParameter('rows', type: 'integer', description: 'Filas por pagina (1 a 100).')]
    #[QueryParameter('q', type: 'string', description: 'Busca por folio de la venta o nombre del cliente.')]
    #[QueryParameter('sort_field', type: 'string', description: 'Campo de orden: id, monto_total, saldo_pendiente, fecha_vencimiento o created_at.')]
    #[QueryParameter('sort_order', type: 'string', description: 'Direccion del orden: asc o desc.')]
    #[QueryParameter('filtro_estado', type: 'string', description: 'Estado: pendiente, pagada o anulada; vacio para todos.')]
    #[QueryParameter('filtro_cliente_id', type: 'string', description: 'Ulid del cliente.')]
    #[QueryParameter('vencidas', type: 'boolean', description: 'Solo cuentas pendientes vencidas.')]
    #[QueryParameter('filtro_fecha_vencimiento_desde', type: 'string', format: 'date', description: 'Vencimiento desde.')]
    #[QueryParameter('filtro_fecha_vencimiento_hasta', type: 'string', format: 'date', description: 'Vencimiento hasta.')]
    #[QueryParameter('filtro_saldo_pendiente_min', type: 'float', description: 'Saldo pendiente minimo.')]
    #[QueryParameter('filtro_cliente', type: 'string', description: 'Nombre del cliente.')]
    public function index(Request $request)
    {
        $listado = Listado::aplicar(
            $request,
            CuentaCobrar::query()->with(['cliente:id,ulid,nombre', 'venta:id,ulid,folio']),
            [
                'campos_ordenables' => self::CAMPOS_ORDENABLES,
                'orden_por_defecto' => 'id',
                'direccion_por_defecto' => 'desc',
                'filtros' => [
                    'cliente' => [
                        'operador' => 'like',
                        'columnas' => [],
                        'relaciones' => [['relacion' => 'cliente', 'columna' => 'nombre']],
                    ],
                    // DAT-08: el filtro recibe el ulid publicado del cliente.
                    // Correccion (UI19-H6c1b): Listado valida el ulid y aplica el whereHas.
                    'cliente_id' => [
                        'operador' => 'relacion',
                        'tabla' => 'clientes',
                        'relacion' => 'cliente',
                        'columna' => 'ulid',
                        'columna_validacion' => 'ulid',
                    ],
                    'estado' => '=',
                    'fecha_vencimiento' => ['operador' => 'rango_fechas'],
                    'saldo_pendiente' => ['operador' => 'rango'],
                ],
                'filtros_por_defecto' => ['estado' => 'pendiente'],
                'busqueda' => [
                    ['relacion' => 'venta', 'columna' => 'folio'],
                    ['relacion' => 'cliente', 'columna' => 'nombre'],
                ],
                'alcances' => [
                    'vencidas' => [
                        'parametro' => 'vencidas',
                        'aplicar' => fn (Builder $consulta) => $consulta
                            ->where('estado', 'pendiente')
                            ->whereDate('fecha_vencimiento', '<', now()->toDateString()),
                    ],
                ],
            ],
            $this->permisosDe($request, 'cuentas_cobrar', ['ver', 'crear', 'registrar_abono', 'anular']),
        );

        return CuentaCobrarResource::collection($listado['items'])->additional(['meta' => $listado['meta']]);
    }

    public function show(CuentaCobrar $cuentaCobrar)
    {
        $cuentaCobrar->load(['cliente', 'venta', 'abonos.metodoPago']);

        return new CuentaCobrarResource($cuentaCobrar);
    }

    /**
     * DAT-08: la ruta resuelve la cuenta por ulid (binding); la Action sigue recibiendo el id
     * interno y bloqueando por él.
     */
    public function registrarAbono(RegistrarAbonoRequest $request, CuentaCobrar $cuentaCobrar, RegistrarAbono $action, TerminalDeSesion $terminalDeSesion)
    {
        $id = (int) $cuentaCobrar->getKey();
        $usuario = $request->user();

        if ($usuario === null) {
            abort(401);
        }

        $dto = $request->toDto();

        $abono = $action->ejecutar($dto, $id, $usuario, $terminalDeSesion->actual($usuario, $request->hasSession() ? $request->session() : null));

        $cuenta = CuentaCobrar::with('cliente')->findOrFail($id);

        return response()->json([
            'data' => [
                // DAT-08: el abono sale por su Resource (ulid), no como modelo crudo con ids internos.
                'abono' => new AbonoCuentaResource($abono),
                'cuenta' => [
                    'id' => (string) $cuenta->getAttribute('ulid'),
                    'saldo_pendiente' => DecimalApi::dinero($cuenta->saldo_pendiente),
                    /** @var 'pendiente'|'pagada'|'anulada' */
                    'estado' => $cuenta->estado,
                ],
            ],
            'message' => 'Abono registrado correctamente',
        ]);
    }

    public function anular(CuentaCobrar $cuentaCobrar, AnularCuenta $action)
    {
        $action->ejecutar((int) $cuentaCobrar->getKey());

        return response()->json(['message' => 'Cuenta por cobrar anulada correctamente.']);
    }

    public function reporte(ConsultarReporteTenantRequest $request, ObtenerReporteCuentasCobrar $reporte): JsonResponse
    {
        $resultado = $reporte->ejecutar($request->toDto());
        $usuario = $request->user();
        $resultado['meta']['permisos']['exportar'] = $usuario instanceof Usuario && $usuario->tienePermiso('reportes.exportar')
            && app(Planes::class)->deTenant((int) $usuario->getAttribute('tenant_id'))->incluye('reportes_csv');

        return response()->json($resultado);
    }

    #[Response(description: 'Archivo CSV del reporte', mediaType: 'text/csv; charset=UTF-8', format: 'binary')]
    #[Response(status: 403, description: 'Falta el permiso de lectura o reportes.exportar', type: 'array{message: string, error_code: string}')]
    #[Response(status: 422, description: 'Filtros inválidos o más de 10 000 filas', type: "array{message: string, error_code: 'reporte_exportacion_limite', limite: int}|array{message: string, errors: array<string, list<string>>}")]
    public function exportar(ConsultarReporteTenantRequest $request, ObtenerReporteCuentasCobrar $reporte, ExportarReporteCsv $exportar): BinaryFileResponse
    {
        $consulta = $request->toDto();
        $resultado = $reporte->ejecutar(new ConsultarReporteTenantDto(1, ExportarReporteCsv::LIMITE, $consulta->limite));

        return $exportar->ejecutar('cuentas-cobrar', $resultado, ['id', 'cliente_nombre', 'fecha_vencimiento', 'saldo_pendiente'], ['id', 'saldo_pendiente'], ['total_pendiente', 'total_vencido', 'por_antiguedad']);
    }

    /**
     * Un booleano por acción: el OpenAPI lo documenta como objeto, no como lista.
     *
     * @param  list<string>  $acciones
     * @return array<string, bool>
     */
    private function permisosDe(Request $request, string $modulo, array $acciones): array
    {
        $usuario = $request->user();
        $resultado = [];
        foreach ($acciones as $accion) {
            $resultado[$accion] = $usuario->tienePermiso("{$modulo}.{$accion}");
        }

        return $resultado;
    }
}
