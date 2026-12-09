<?php

declare(strict_types=1);

namespace App\Modules\Gastos\Http\Controllers;

use App\Aplicacion\Gastos\AnularGasto;
use App\Aplicacion\Gastos\RegistrarGasto;
use App\Aplicacion\Reportes\ExportarReporteCsv;
use App\Aplicacion\Sesion\TerminalDeSesion;
use App\Http\Controllers\Controller;
use App\Modules\Gastos\Http\Requests\AnularGastoRequest;
use App\Modules\Gastos\Http\Requests\CrearGastoRequest;
use App\Modules\Gastos\Http\Requests\ListarGastosRequest;
use App\Modules\Gastos\Http\Resources\GastoResource;
use App\Modules\Gastos\Models\Gasto;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Support\Listado;
use App\Modules\Nucleo\Support\SucursalOperacion;
use Dedoc\Scramble\Attributes\QueryParameter;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

/**
 * Sin pantalla propia (ver el reporte) -- vive dentro de la vista de
 * caja de TPV, por eso index() no pagina ni filtra por nada mas que la
 * sesion de caja que el frontend ya conoce (viene de GET /caja/actual).
 * I3: el listado general conserva el filtro por caja para la pantalla de TPV.
 * store() nunca acepta caja_sesion_id del cliente -- RegistrarGasto la
 * resuelve el mismo, igual que VentaService con la venta.
 */
class GastoController extends Controller
{
    #[QueryParameter('page', type: 'integer', description: 'Pagina solicitada.')]
    #[QueryParameter('rows', type: 'integer', description: 'Filas por pagina (1 a 100).')]
    #[QueryParameter('caja_sesion_id', type: 'string', description: 'Ulid de la sesion de caja.')]
    #[QueryParameter('q', type: 'string', description: 'Busca por descripcion.')]
    #[QueryParameter('filtro_fecha_desde', type: 'string', format: 'date', description: 'Fecha desde.')]
    #[QueryParameter('filtro_fecha_hasta', type: 'string', format: 'date', description: 'Fecha hasta.')]
    #[QueryParameter('filtro_monto_min', type: 'float', description: 'Monto minimo.')]
    #[QueryParameter('filtro_monto_max', type: 'float', description: 'Monto maximo.')]
    #[QueryParameter('filtro_sucursal_id', type: 'integer', description: 'Sucursal visible para quien tiene sucursales.todas.')]
    #[QueryParameter('filtro_estado', type: 'string', description: 'Activo por defecto; anulado o vacío para ampliar el filtro.')]
    #[QueryParameter('filtro_categoria_id', type: 'integer', description: 'Categoría del gasto.')]
    #[QueryParameter('filtro_usuario_id', type: 'integer', description: 'Usuario que registró el gasto.')]
    public function index(ListarGastosRequest $request): AnonymousResourceCollection
    {
        $listado = $this->listado($request);

        return GastoResource::collection($listado['items'])->additional(['meta' => $listado['meta']]);
    }

    public function csv(ListarGastosRequest $request, ExportarReporteCsv $exportar): BinaryFileResponse
    {
        $request->query->set('rows', '100');
        $request->query->set('page', '1');
        $listado = $this->listado($request);
        $total = $listado['meta']['total'];
        $exportar->exigirLimite($total);

        $items = $listado['items'];
        for ($pagina = 2; $pagina <= (int) ceil($total / 100); $pagina++) {
            $request->query->set('page', (string) $pagina);
            array_push($items, ...$this->listado($request)['items']);
        }

        $detalle = GastoResource::collection($items)->resolve($request);

        return $exportar->ejecutar('gastos', ['data' => ['detalle' => $detalle], 'meta' => ['total' => $total]],
            ['id', 'fecha', 'descripcion', 'monto', 'categoria_nombre', 'estado'], ['monto'], []);
    }

    /** @return array{items: array<int, mixed>, meta: array{total: int, page: int, rows: int, filtros_aplicados: object, permisos: array<string, mixed>}} */
    private function listado(ListarGastosRequest $request): array
    {
        $usuario = $request->user();
        $sucursalSolicitada = $request->filled('filtro_sucursal_id')
            ? (int) $request->query('filtro_sucursal_id')
            : null;
        $sucursalFiltro = $usuario instanceof Usuario
            ? SucursalOperacion::paraFiltro($usuario, $sucursalSolicitada)
            : null;

        $caja = $request->toDto()->cajaSesionId;

        return Listado::aplicar(
            $request,
            Gasto::query()->with(['categoria', 'cajaSesion'])
                ->when($caja !== null, fn (Builder $consulta) => $consulta->where('caja_sesion_id', $caja))
                ->when($sucursalFiltro !== null, fn (Builder $consulta) => $consulta->where('sucursal_id', $sucursalFiltro)),
            [
                'campos_ordenables' => ['fecha', 'monto'],
                'orden_por_defecto' => 'fecha',
                'direccion_por_defecto' => 'desc',
                'filtros' => [
                    'categoria_id' => '=',
                    'usuario_id' => '=',
                    'estado' => '=',
                    'descripcion' => 'like',
                    'fecha' => ['operador' => 'rango_fechas'],
                    'monto' => ['operador' => 'rango'],
                ],
                'filtros_por_defecto' => ['estado' => 'activo'],
                'busqueda' => ['descripcion'],
            ],
            ['crear' => $usuario?->tienePermiso('gastos.crear') ?? false],
        );
    }

    public function show(Request $request, Gasto $gasto): GastoResource
    {
        $usuario = $request->user();
        abort_unless($usuario instanceof Usuario, 401);
        $sucursal = SucursalOperacion::paraFiltro($usuario, (int) $gasto->sucursal_id);
        abort_unless($sucursal === (int) $gasto->sucursal_id, 404);

        return new GastoResource($gasto->load(['categoria', 'cajaSesion']));
    }

    public function anular(AnularGastoRequest $request, Gasto $gasto, AnularGasto $anular): GastoResource
    {
        $usuario = $request->user();
        abort_unless($usuario instanceof Usuario, 401);

        return new GastoResource($anular->ejecutar($gasto, $request->toDto(), $usuario)->load(['categoria', 'cajaSesion']));
    }

    public function store(CrearGastoRequest $request, RegistrarGasto $registrarGasto, TerminalDeSesion $terminalDeSesion)
    {
        $usuario = $request->user();

        if ($usuario === null) {
            abort(401);
        }

        $gasto = $registrarGasto->ejecutar($request->toDto(), $usuario, $terminalDeSesion->actual($usuario, $request->hasSession() ? $request->session() : null));

        return (new GastoResource($gasto->load(['categoria', 'cajaSesion'])))->response()->setStatusCode(201);
    }
}
