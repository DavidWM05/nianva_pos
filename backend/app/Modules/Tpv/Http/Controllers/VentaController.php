<?php

declare(strict_types=1);

namespace App\Modules\Tpv\Http\Controllers;

use App\Aplicacion\Reportes\ExportarReporteCsv;
use App\Aplicacion\Sesion\TerminalDeSesion;
use App\Aplicacion\Ventas\AnularVenta;
use App\Aplicacion\Ventas\ObtenerReporteVentas;
use App\Aplicacion\Ventas\RegistrarVenta;
use App\Http\Controllers\Controller;
use App\Modules\Crm\Models\Cliente;
use App\Modules\Nucleo\Dtos\ConsultaMetricasSucursalDto;
use App\Modules\Nucleo\Http\Requests\ConsultarMetricasSucursalRequest;
use App\Modules\Nucleo\Http\Support\OperacionSupervisorHttp;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Services\Planes;
use App\Modules\Nucleo\Services\TenantContext;
use App\Modules\Nucleo\Support\DecimalApi;
use App\Modules\Nucleo\Support\Listado;
use App\Modules\Nucleo\Support\SucursalOperacion;
use App\Modules\Precios\Support\ContextoPrecio;
use App\Modules\Tpv\Dtos\LineaVentaDto;
use App\Modules\Tpv\Http\Requests\AnularVentaRequest;
use App\Modules\Tpv\Http\Requests\CotizarVentaRequest;
use App\Modules\Tpv\Http\Requests\CrearVentaRequest;
use App\Modules\Tpv\Http\Resources\CotizacionVentaLineaResource;
use App\Modules\Tpv\Http\Resources\VentaResource;
use App\Modules\Tpv\Models\Venta;
use App\Modules\Tpv\Services\VentaService;
use Carbon\CarbonImmutable;
use Dedoc\Scramble\Attributes\HeaderParameter;
use Dedoc\Scramble\Attributes\QueryParameter;
use Dedoc\Scramble\Attributes\Response;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

/**
 * Vive en Tpv (no en Crm) a proposito: Tpv ya depende de Crm (Venta
 * pertenece a Cliente), invertir esa dependencia haria que ambos modulos
 * se importaran entre si. La ruta HTTP igual queda anidada bajo
 * /api/clientes/{cliente}/ventas (ver routes/api.php) -- el URL no tiene
 * que reflejar en que modulo vive el controlador.
 *
 * store() delega la orquestacion entre modulos en
 * App\Aplicacion\Ventas\RegistrarVenta. anular() usa AnularVenta y cotizar()
 * sigue llamando a VentaService; los errores de negocio se mapean a JSON 422 en
 * bootstrap/app.php.
 */
class VentaController extends Controller
{
    private const CAMPOS_ORDENABLES = ['fecha', 'total'];

    public function porCliente(Cliente $cliente)
    {
        $ventas = Venta::where('cliente_id', $cliente->id)
            ->orderByDesc('fecha')
            ->limit(50)
            ->get(['id', 'ulid', 'folio', 'fecha', 'total', 'estado', 'es_venta_sombra']);

        // Las mismas columnas del get(), mapeadas una por una: así el contrato publica esas cinco
        // y no la venta completa.
        $filas = [];
        foreach ($ventas as $venta) {
            $filas[] = [
                'id' => (string) $venta->getAttribute('ulid'),
                'folio' => $venta->getAttribute('folio'),
                'fecha' => $venta->getAttribute('fecha'),
                'total' => DecimalApi::dinero($venta->getAttribute('total')),
                /** @var 'completada'|'anulada' */
                'estado' => $venta->getAttribute('estado'),
                'es_venta_sombra' => (bool) $venta->getAttribute('es_venta_sombra'),
            ];
        }

        return response()->json(['data' => $filas]);
    }

    #[QueryParameter('page', type: 'integer', description: 'Pagina solicitada.')]
    #[QueryParameter('rows', type: 'integer', description: 'Filas por pagina (1 a 100).')]
    #[QueryParameter('q', type: 'string', description: 'Busca por folio o nombre del cliente.')]
    #[QueryParameter('sort_field', type: 'string', description: 'Campo de orden: fecha o total.')]
    #[QueryParameter('sort_order', type: 'string', description: 'Direccion del orden: asc o desc.')]
    #[QueryParameter('filtro_cliente', type: 'string', description: 'Nombre del cliente.')]
    #[QueryParameter('filtro_folio', type: 'string', description: 'Folio exacto de la venta.')]
    #[QueryParameter('filtro_estado', type: 'string', description: 'Estado de la venta: completada o anulada.')]
    #[QueryParameter('filtro_fecha_desde', type: 'string', format: 'date', description: 'Fecha de la venta desde.')]
    #[QueryParameter('filtro_fecha_hasta', type: 'string', format: 'date', description: 'Fecha de la venta hasta.')]
    #[QueryParameter('filtro_total_min', type: 'float', description: 'Total minimo.')]
    #[QueryParameter('filtro_total_max', type: 'float', description: 'Total maximo.')]
    #[QueryParameter('filtro_metodo_pago_id', type: 'integer', description: 'Metodo de pago del tenant.')]
    #[QueryParameter('filtro_sucursal_id', type: 'integer', description: 'Sucursal visible para quien tiene sucursales.todas.')]
    public function index(Request $request)
    {
        $usuario = $request->user();
        $sucursalSolicitada = $request->query->has('filtro_sucursal_id')
            ? (int) $request->query('filtro_sucursal_id')
            : null;
        $sucursalFiltro = $usuario instanceof Usuario
            ? SucursalOperacion::paraFiltro($usuario, $sucursalSolicitada)
            : null;

        $alcances = [];
        if ($request->query->has('filtro_sucursal_id') && $sucursalFiltro !== null) {
            $alcances['sucursal'] = [
                'parametro' => 'filtro_sucursal_id',
                'valor' => true,
                'aplicar' => fn (Builder $consulta) => $consulta->where('sucursal_id', $sucursalFiltro),
            ];
        }

        $listado = Listado::aplicar(
            $request,
            Venta::query()->with(['cliente:id,ulid,nombre', 'pagos.metodoPago:id,nombre']),
            [
                'campos_ordenables' => self::CAMPOS_ORDENABLES,
                'orden_por_defecto' => 'fecha',
                'direccion_por_defecto' => 'desc',
                'filtros' => [
                    'cliente' => [
                        'operador' => 'like',
                        'columnas' => [],
                        'relaciones' => [['relacion' => 'cliente', 'columna' => 'nombre']],
                    ],
                    'folio' => '=',
                    'estado' => '=',
                    'fecha' => ['operador' => 'rango_fechas'],
                    'total' => ['operador' => 'rango'],
                    'metodo_pago_id' => [
                        'operador' => 'relacion',
                        'tabla' => 'metodos_pago',
                        'relacion' => 'pagos',
                        'columna' => 'metodo_pago_id',
                    ],
                ],
                'busqueda' => ['folio', ['relacion' => 'cliente', 'columna' => 'nombre']],
                'alcances' => $alcances,
            ],
            ['anular' => $usuario?->tienePermiso('ventas.anular') ?? false],
        );

        return VentaResource::collection($listado['items'])->additional(['meta' => $listado['meta']]);
    }

    public function show(Venta $venta)
    {
        return new VentaResource($venta->load(['cliente', 'pagos.metodoPago', 'detalles.variante.producto', 'detalles.variante.valoresAtributo.valor.atributo']));
    }

    /**
     * Orquestacion: App\Aplicacion\Ventas\RegistrarVenta.
     */
    #[HeaderParameter(OperacionSupervisorHttp::CABECERA, description: 'Token opaco de supervisor para la operación autorizada.', type: 'string')]
    public function store(CrearVentaRequest $request, RegistrarVenta $registrarVenta, TerminalDeSesion $terminalDeSesion)
    {
        $usuario = $request->user();

        if ($usuario === null) {
            abort(401);
        }

        $venta = $registrarVenta->ejecutar($request->toDto(), $usuario, OperacionSupervisorHttp::de($request), $terminalDeSesion->actual($usuario, $request->hasSession() ? $request->session() : null));

        $venta->load(['cliente', 'pagos.metodoPago', 'detalles.variante.producto', 'detalles.variante.valoresAtributo.valor.atributo']);

        return (new VentaResource($venta))->response()->setStatusCode(201);
    }

    #[HeaderParameter(OperacionSupervisorHttp::CABECERA, description: 'Token opaco de supervisor para la operación autorizada.', type: 'string')]
    public function anular(AnularVentaRequest $request, Venta $venta, AnularVenta $anularVenta)
    {
        $usuario = $request->user();

        if ($usuario === null) {
            abort(401);
        }

        $venta = $anularVenta->ejecutar($request->toDto(), $venta, $usuario, OperacionSupervisorHttp::de($request));
        $venta->load(['cliente', 'pagos.metodoPago', 'detalles.variante.producto', 'detalles.variante.valoresAtributo.valor.atributo']);

        return new VentaResource($venta);
    }

    public function cotizar(CotizarVentaRequest $request, VentaService $ventaService)
    {
        $usuario = $request->user();

        if ($usuario === null) {
            abort(401);
        }

        $dto = $request->toDto();
        $items = array_map(
            fn (LineaVentaDto $item) => [
                'variante_id' => $item->varianteId,
                ...($item->presentacionId === null ? [] : ['presentacion_id' => $item->presentacionId]),
                'cantidad' => $item->cantidad,
            ],
            $dto->items,
        );

        $tenantId = app(TenantContext::class)->id();

        if ($tenantId === null) {
            abort(500);
        }

        [$lineas, $subtotal, $impuesto] = $ventaService->cotizarItemsConImpuestos($tenantId, $items, new ContextoPrecio($tenantId, $usuario->getAttribute('sucursal_id') === null ? null : (int) $usuario->getAttribute('sucursal_id'), $dto->clienteId, CarbonImmutable::now(), $dto->listaPrecioId));

        $itemsCotizados = [];
        foreach ($lineas as $linea) {
            $itemsCotizados[] = new CotizacionVentaLineaResource($linea);
        }

        return response()->json(['data' => ['items' => $itemsCotizados, 'subtotal' => DecimalApi::dinero($subtotal), 'impuesto' => DecimalApi::dinero($impuesto)]]);
    }

    public function reporte(ConsultarMetricasSucursalRequest $request, ObtenerReporteVentas $obtenerReporteVentas): JsonResponse
    {
        $usuario = $request->user();
        $resultado = $obtenerReporteVentas->ejecutar($request->toDto(), $usuario instanceof Usuario && $usuario->tienePermiso('reportes.costos'));
        $resultado['meta']['permisos']['exportar'] = $usuario instanceof Usuario && $usuario->tienePermiso('reportes.exportar')
            && app(Planes::class)->deTenant((int) $usuario->getAttribute('tenant_id'))->incluye('reportes_csv');

        return response()->json($resultado);
    }

    #[Response(description: 'Archivo CSV del reporte', mediaType: 'text/csv; charset=UTF-8', format: 'binary')]
    #[Response(status: 403, description: 'Falta el permiso de lectura o reportes.exportar', type: 'array{message: string, error_code: string}')]
    #[Response(status: 422, description: 'Filtros inválidos o más de 10 000 filas', type: "array{message: string, error_code: 'reporte_exportacion_limite', limite: int}|array{message: string, errors: array<string, list<string>>}")]
    public function exportar(ConsultarMetricasSucursalRequest $request, ObtenerReporteVentas $reporte, ExportarReporteCsv $exportar): BinaryFileResponse
    {
        $consulta = $request->toDto();
        $usuario = $request->user();
        $resultado = $reporte->ejecutar(
            new ConsultaMetricasSucursalDto($consulta->sucursalId, $consulta->desde, $consulta->hasta, 1, ExportarReporteCsv::LIMITE),
            $usuario instanceof Usuario && $usuario->tienePermiso('reportes.costos'),
        );

        return $exportar->ejecutar('ventas', $resultado, ['tipo', 'folio', 'fecha', 'importe_comercial'], ['importe_comercial'], ['totales', 'rentabilidad']);
    }
}
