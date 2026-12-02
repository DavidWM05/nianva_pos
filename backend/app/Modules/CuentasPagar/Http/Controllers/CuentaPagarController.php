<?php

namespace App\Modules\CuentasPagar\Http\Controllers;

use App\Aplicacion\CuentasPagar\AnularCuenta;
use App\Aplicacion\CuentasPagar\RegistrarPago;
use App\Aplicacion\Reportes\ExportarReporteCsv;
use App\Aplicacion\Reportes\ObtenerReporteCuentasPagar;
use App\Aplicacion\Sesion\TerminalDeSesion;
use App\Http\Controllers\Controller;
use App\Modules\CuentasPagar\Http\Requests\RegistrarPagoRequest;
use App\Modules\CuentasPagar\Http\Resources\AbonoPagarResource;
use App\Modules\CuentasPagar\Http\Resources\CuentaPagarResource;
use App\Modules\CuentasPagar\Models\CuentaPagar;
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

class CuentaPagarController extends Controller
{
    private const CAMPOS_ORDENABLES = ['id', 'monto_total', 'saldo_pendiente', 'fecha_vencimiento', 'created_at'];

    #[QueryParameter('page', type: 'integer', description: 'Pagina solicitada.')]
    #[QueryParameter('rows', type: 'integer', description: 'Filas por pagina (1 a 100).')]
    #[QueryParameter('q', type: 'string', description: 'Busca por folio de la compra o razon social del proveedor.')]
    #[QueryParameter('sort_field', type: 'string', description: 'Campo de orden: id, monto_total, saldo_pendiente, fecha_vencimiento o created_at.')]
    #[QueryParameter('sort_order', type: 'string', description: 'Direccion del orden: asc o desc.')]
    #[QueryParameter('filtro_estado', type: 'string', description: 'Estado: pendiente, pagada o anulada; vacio para todos.')]
    #[QueryParameter('filtro_proveedor_id', type: 'integer', description: 'Id interno del proveedor del tenant.')]
    #[QueryParameter('vencidas', type: 'boolean', description: 'Solo cuentas pendientes vencidas.')]
    #[QueryParameter('filtro_fecha_vencimiento_desde', type: 'string', format: 'date', description: 'Vencimiento desde.')]
    #[QueryParameter('filtro_fecha_vencimiento_hasta', type: 'string', format: 'date', description: 'Vencimiento hasta.')]
    #[QueryParameter('filtro_saldo_pendiente_min', type: 'float', description: 'Saldo pendiente minimo.')]
    #[QueryParameter('filtro_proveedor', type: 'string', description: 'Razon social del proveedor.')]
    public function index(Request $request)
    {
        $listado = Listado::aplicar(
            $request,
            CuentaPagar::query()->with(['proveedor:id,razon_social', 'compra:id,ulid,folio']),
            [
                'campos_ordenables' => self::CAMPOS_ORDENABLES,
                'orden_por_defecto' => 'id',
                'direccion_por_defecto' => 'desc',
                'filtros' => [
                    'proveedor_id' => [
                        'operador' => 'relacion',
                        'tabla' => 'proveedores',
                        'relacion' => 'proveedor',
                        'columna' => 'id',
                    ],
                    'proveedor' => [
                        'operador' => 'like',
                        'columnas' => [],
                        'relaciones' => [['relacion' => 'proveedor', 'columna' => 'razon_social']],
                    ],
                    'estado' => '=',
                    'fecha_vencimiento' => ['operador' => 'rango_fechas'],
                    'saldo_pendiente' => ['operador' => 'rango'],
                ],
                'filtros_por_defecto' => ['estado' => 'pendiente'],
                'busqueda' => [
                    ['relacion' => 'compra', 'columna' => 'folio'],
                    ['relacion' => 'proveedor', 'columna' => 'razon_social'],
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
            $this->permisosDe($request, 'cuentas_pagar', ['ver', 'registrar_pago']),
        );

        return CuentaPagarResource::collection($listado['items'])->additional(['meta' => $listado['meta']]);
    }

    public function show(CuentaPagar $cuentaPagar)
    {
        $cuentaPagar->load(['proveedor', 'compra', 'abonos.metodoPago']);

        return new CuentaPagarResource($cuentaPagar);
    }

    /**
     * DAT-08: la ruta resuelve la cuenta por ulid (binding); la Action sigue recibiendo el id
     * interno y bloqueando por él.
     */
    public function registrarPago(RegistrarPagoRequest $request, CuentaPagar $cuentaPagar, RegistrarPago $action, TerminalDeSesion $terminalDeSesion)
    {
        $id = (int) $cuentaPagar->getKey();
        $usuario = $request->user();

        if ($usuario === null) {
            abort(401);
        }

        $dto = $request->toDto();

        $abono = $action->ejecutar($dto, $id, $usuario, $terminalDeSesion->actual($usuario, $request->hasSession() ? $request->session() : null));

        $cuenta = CuentaPagar::with('proveedor')->findOrFail($id);

        return response()->json([
            'data' => [
                // DAT-08: el pago sale por su Resource (ulid), no como modelo crudo con ids internos.
                'abono' => new AbonoPagarResource($abono),
                'cuenta' => [
                    'id' => (string) $cuenta->getAttribute('ulid'),
                    'saldo_pendiente' => DecimalApi::dinero($cuenta->saldo_pendiente),
                    /** @var 'pendiente'|'pagada'|'anulada' */
                    'estado' => $cuenta->estado,
                ],
            ],
            'message' => 'Pago registrado correctamente',
        ]);
    }

    public function anular(CuentaPagar $cuentaPagar, AnularCuenta $action)
    {
        $action->ejecutar((int) $cuentaPagar->getKey());

        return response()->json(['message' => 'Cuenta por pagar anulada correctamente.']);
    }

    public function reporte(ConsultarReporteTenantRequest $request, ObtenerReporteCuentasPagar $reporte): JsonResponse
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
    public function exportar(ConsultarReporteTenantRequest $request, ObtenerReporteCuentasPagar $reporte, ExportarReporteCsv $exportar): BinaryFileResponse
    {
        $consulta = $request->toDto();
        $resultado = $reporte->ejecutar(new ConsultarReporteTenantDto(1, ExportarReporteCsv::LIMITE, $consulta->limite));

        return $exportar->ejecutar('cuentas-pagar', $resultado, ['id', 'proveedor_nombre', 'fecha_vencimiento', 'saldo_pendiente'], ['id', 'saldo_pendiente'], ['total_pendiente', 'total_vencido', 'por_antiguedad']);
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
