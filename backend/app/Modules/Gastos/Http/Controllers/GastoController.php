<?php

declare(strict_types=1);

namespace App\Modules\Gastos\Http\Controllers;

use App\Aplicacion\Gastos\RegistrarGasto;
use App\Aplicacion\Sesion\TerminalDeSesion;
use App\Http\Controllers\Controller;
use App\Modules\Gastos\Http\Requests\CrearGastoRequest;
use App\Modules\Gastos\Http\Requests\ListarGastosRequest;
use App\Modules\Gastos\Http\Resources\GastoResource;
use App\Modules\Gastos\Models\Gasto;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Support\Listado;
use App\Modules\Nucleo\Support\SucursalOperacion;
use Dedoc\Scramble\Attributes\QueryParameter;
use Illuminate\Database\Eloquent\Builder;

/**
 * Sin pantalla propia (ver el reporte) -- vive dentro de la vista de
 * caja de TPV, por eso index() no pagina ni filtra por nada mas que la
 * sesion de caja que el frontend ya conoce (viene de GET /caja/actual).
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
    public function index(ListarGastosRequest $request)
    {
        $usuario = $request->user();
        $sucursalSolicitada = $request->query->has('filtro_sucursal_id')
            ? (int) $request->query('filtro_sucursal_id')
            : null;
        $sucursalFiltro = $usuario instanceof Usuario
            ? SucursalOperacion::paraFiltro($usuario, $sucursalSolicitada)
            : null;

        $listado = Listado::aplicar(
            $request,
            Gasto::query()
                ->when($request->toDto()->cajaSesionId !== null, fn (Builder $consulta) => $consulta->where('caja_sesion_id', $request->toDto()->cajaSesionId))
                ->when($sucursalFiltro !== null, fn (Builder $consulta) => $consulta->where('sucursal_id', $sucursalFiltro)),
            [
                'campos_ordenables' => ['fecha', 'monto'],
                'orden_por_defecto' => 'fecha',
                'direccion_por_defecto' => 'desc',
                'filtros' => [
                    'descripcion' => 'like',
                    'fecha' => ['operador' => 'rango_fechas'],
                    'monto' => ['operador' => 'rango'],
                ],
                'busqueda' => ['descripcion'],
            ],
            ['crear' => $usuario?->tienePermiso('gastos.crear') ?? false],
        );

        return GastoResource::collection($listado['items'])->additional(['meta' => $listado['meta']]);
    }

    public function store(CrearGastoRequest $request, RegistrarGasto $registrarGasto, TerminalDeSesion $terminalDeSesion)
    {
        $usuario = $request->user();

        if ($usuario === null) {
            abort(401);
        }

        $gasto = $registrarGasto->ejecutar($request->toDto(), $usuario, $terminalDeSesion->actual($usuario, $request->hasSession() ? $request->session() : null));

        return (new GastoResource($gasto))->response()->setStatusCode(201);
    }
}
