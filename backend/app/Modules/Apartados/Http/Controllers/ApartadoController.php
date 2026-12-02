<?php

declare(strict_types=1);

namespace App\Modules\Apartados\Http\Controllers;

use App\Aplicacion\Apartados\CancelarApartado;
use App\Aplicacion\Apartados\CrearApartado;
use App\Aplicacion\Apartados\LiquidarApartado;
use App\Aplicacion\Apartados\RegistrarAbonoApartado;
use App\Aplicacion\Sesion\TerminalDeSesion;
use App\Http\Controllers\Controller;
use App\Modules\Apartados\Dtos\LiquidarApartadoDto;
use App\Modules\Apartados\Http\Requests\CancelarApartadoRequest;
use App\Modules\Apartados\Http\Requests\CrearApartadoRequest;
use App\Modules\Apartados\Http\Requests\RegistrarAbonoRequest;
use App\Modules\Apartados\Http\Resources\ApartadoResource;
use App\Modules\Apartados\Models\Apartado;
use App\Modules\Nucleo\Http\Support\OperacionSupervisorHttp;
use App\Modules\Nucleo\Support\DecimalApi;
use App\Modules\Nucleo\Support\Listado;
use Dedoc\Scramble\Attributes\HeaderParameter;
use Dedoc\Scramble\Attributes\QueryParameter;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;

/**
 * Como VentaController, nunca calcula un precio ni atrapa las excepciones
 * de negocio (ApartadoSaldoInsuficienteException, AbonoPagoNoCuadraException,
 * ApartadoEstadoInvalidoException, y las que ApartadoService hereda de Tpv/
 * Inventario al liquidar) -- todo eso vive en ApartadoService y se mapea a
 * JSON 422 en bootstrap/app.php.
 */
class ApartadoController extends Controller
{
    private const CAMPOS_ORDENABLES = ['fecha_creacion', 'fecha_vencimiento', 'total'];

    private const DIAS_POR_VENCER = 7;

    #[QueryParameter('page', type: 'integer', description: 'Pagina solicitada.')]
    #[QueryParameter('rows', type: 'integer', description: 'Filas por pagina (1 a 100).')]
    #[QueryParameter('q', type: 'string', description: 'Busca por folio o nombre del cliente.')]
    #[QueryParameter('sort_field', type: 'string', description: 'Campo de orden: fecha_creacion, fecha_vencimiento o total.')]
    #[QueryParameter('sort_order', type: 'string', description: 'Direccion del orden: asc o desc.')]
    #[QueryParameter('filtro_cliente', type: 'string', description: 'Nombre del cliente.')]
    #[QueryParameter('filtro_estado', type: 'string', description: 'Estado del apartado: activo, completado o cancelado.')]
    #[QueryParameter('filtro_vencidos', type: 'boolean', description: 'Solo apartados activos vencidos.')]
    #[QueryParameter('filtro_por_vencer', type: 'boolean', description: 'Solo apartados activos que vencen en los proximos 7 dias.')]
    #[QueryParameter('filtro_con_saldo', type: 'boolean', description: 'Solo apartados con total mayor que lo abonado.')]
    #[QueryParameter('filtro_fecha_creacion_desde', type: 'string', format: 'date', description: 'Fecha de creacion desde.')]
    #[QueryParameter('filtro_fecha_creacion_hasta', type: 'string', format: 'date', description: 'Fecha de creacion hasta.')]
    public function index(Request $request)
    {
        $usuario = $request->user();
        $hoy = now()->toDateString();
        $limitePorVencer = now()->addDays(self::DIAS_POR_VENCER)->toDateString();

        $listado = Listado::aplicar(
            $request,
            Apartado::query()->with('cliente:id,ulid,nombre'),
            [
                'campos_ordenables' => self::CAMPOS_ORDENABLES,
                'orden_por_defecto' => 'fecha_creacion',
                'direccion_por_defecto' => 'desc',
                'filtros' => [
                    'cliente' => [
                        'operador' => 'like',
                        'columnas' => [],
                        'relaciones' => [['relacion' => 'cliente', 'columna' => 'nombre']],
                    ],
                    'estado' => '=',
                    'fecha_creacion' => ['operador' => 'rango_fechas'],
                ],
                'busqueda' => ['folio', ['relacion' => 'cliente', 'columna' => 'nombre']],
                'alcances' => [
                    'vencidos' => [
                        'parametro' => 'filtro_vencidos',
                        'aplicar' => function (Builder $consulta) use ($hoy): void {
                            $consulta->where('estado', 'activo')->whereDate('fecha_vencimiento', '<', $hoy);
                        },
                    ],
                    'por_vencer' => [
                        'parametro' => 'filtro_por_vencer',
                        'aplicar' => function (Builder $consulta) use ($hoy, $limitePorVencer): void {
                            $consulta->where('estado', 'activo')
                                ->whereDate('fecha_vencimiento', '>=', $hoy)
                                ->whereDate('fecha_vencimiento', '<=', $limitePorVencer);
                        },
                    ],
                    'con_saldo' => [
                        'parametro' => 'filtro_con_saldo',
                        'aplicar' => fn (Builder $consulta) => $consulta->whereColumn('total', '>', 'total_abonado'),
                    ],
                ],
            ],
            ['crear' => $usuario->tienePermiso('apartados.crear')],
        );

        return ApartadoResource::collection($listado['items'])->additional(['meta' => $listado['meta']]);
    }

    public function show(Request $request, Apartado $apartado)
    {
        $usuario = $request->user();

        return response()->json([
            'data' => new ApartadoResource($apartado->load(['cliente', 'detalles.variante.producto', 'detalles.variante.valoresAtributo.valor.atributo', 'abonos.pagos.metodoPago'])),
            'meta' => [
                'permisos' => [
                    'abonar' => $usuario->tienePermiso('apartados.abonar'),
                    'cancelar' => $usuario->tienePermiso('apartados.cancelar'),
                ],
            ],
        ]);
    }

    public function store(CrearApartadoRequest $request, CrearApartado $crearApartado)
    {
        $usuario = $request->user();

        if ($usuario === null) {
            abort(401);
        }

        $apartado = $crearApartado->ejecutar($request->toDto(), $usuario);

        $apartado->refresh()->load(['cliente', 'detalles.variante.producto', 'detalles.variante.valoresAtributo.valor.atributo']);

        return (new ApartadoResource($apartado))->response()->setStatusCode(201);
    }

    public function registrarAbono(RegistrarAbonoRequest $request, Apartado $apartado, RegistrarAbonoApartado $registrarAbonoApartado, TerminalDeSesion $terminalDeSesion)
    {
        $usuario = $request->user();

        if ($usuario === null) {
            abort(401);
        }

        $registrarAbonoApartado->ejecutar($request->toDto(), $apartado, $usuario, $terminalDeSesion->actual($usuario, $request->hasSession() ? $request->session() : null));

        return new ApartadoResource($apartado->fresh(['cliente', 'detalles.variante.producto', 'detalles.variante.valoresAtributo.valor.atributo', 'abonos.pagos.metodoPago']));
    }

    public function liquidar(Request $request, Apartado $apartado, LiquidarApartado $liquidarApartado, TerminalDeSesion $terminalDeSesion)
    {
        // No hay payload que validar: se conserva el Request y el contrato de esta ruta.
        $usuario = $request->user();
        abort_if($usuario === null, 401);
        $terminal = $terminalDeSesion->actual($usuario, $request->hasSession() ? $request->session() : null);
        $liquidarApartado->ejecutar(new LiquidarApartadoDto, $apartado, $usuario, $terminal);

        return new ApartadoResource($apartado->fresh(['cliente', 'detalles.variante.producto', 'detalles.variante.valoresAtributo.valor.atributo', 'abonos.pagos.metodoPago']));
    }

    #[HeaderParameter(OperacionSupervisorHttp::CABECERA, description: 'Token opaco de supervisor para la operación autorizada.', type: 'string')]
    public function cancelar(CancelarApartadoRequest $request, Apartado $apartado, CancelarApartado $cancelarApartado)
    {
        $usuario = $request->user();

        if ($usuario === null) {
            abort(401);
        }

        $resultado = $cancelarApartado->ejecutar($request->toDto(), $apartado, $usuario, OperacionSupervisorHttp::de($request));

        return response()->json([
            'data' => new ApartadoResource($resultado->apartado->load(['cliente', 'detalles.variante.producto', 'detalles.variante.valoresAtributo.valor.atributo', 'abonos.pagos.metodoPago'])),
            'meta' => [
                'tiene_abonos_pendientes' => $resultado->tieneAbonosPendientes,
                'monto_abonado_pendiente' => DecimalApi::dinero($resultado->montoAbonadoPendiente),
            ],
        ]);
    }
}
