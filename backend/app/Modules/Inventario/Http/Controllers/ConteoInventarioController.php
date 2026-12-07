<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Http\Controllers;

use App\Aplicacion\Inventario\AplicarConteo;
use App\Aplicacion\Inventario\CancelarConteo;
use App\Aplicacion\Inventario\CapturarLineasConteo;
use App\Aplicacion\Inventario\ConsultarConteo;
use App\Aplicacion\Inventario\CrearConteo;
use App\Aplicacion\Inventario\RevisarConteo;
use App\Http\Controllers\Controller;
use App\Modules\Inventario\Http\Requests\CapturarConteoRequest;
use App\Modules\Inventario\Http\Requests\CrearConteoRequest;
use App\Modules\Inventario\Http\Resources\ConteoInventarioResource;
use App\Modules\Inventario\Http\Resources\RevisionConteoResource;
use App\Modules\Inventario\Models\ConteoInventario;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Support\Listado;
use App\Modules\Nucleo\Support\SucursalOperacion;
use Dedoc\Scramble\Attributes\QueryParameter;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

final class ConteoInventarioController extends Controller
{
    #[QueryParameter('page', type: 'integer')]
    #[QueryParameter('rows', type: 'integer')]
    #[QueryParameter('q', type: 'string')]
    #[QueryParameter('sort_field', type: 'string')]
    #[QueryParameter('sort_order', type: 'string')]
    #[QueryParameter('filtro_sucursal_id', type: 'integer')]
    #[QueryParameter('filtro_estado', type: 'string')]
    #[QueryParameter('filtro_fecha_desde', type: 'string')]
    #[QueryParameter('filtro_fecha_hasta', type: 'string')]
    public function index(Request $request, ConsultarConteo $conteos): AnonymousResourceCollection
    {
        $usuario = $this->usuario($request);
        $solicitada = $request->query('filtro_sucursal_id');
        $sucursal = SucursalOperacion::paraFiltro($usuario, is_string($solicitada) && ctype_digit($solicitada) ? (int) $solicitada : null);
        $resultado = Listado::aplicar($request, $conteos->consulta($usuario, $sucursal), [
            'campos_ordenables' => ['folio', 'estado', 'created_at'],
            'orden_por_defecto' => 'created_at',
            'direccion_por_defecto' => 'desc',
            'busqueda' => ['folio'],
            'filtros' => [
                'estado' => '=',
                'fecha' => ['operador' => 'rango_fechas', 'columna' => 'created_at'],
            ],
        ], ['ver' => true]);

        return ConteoInventarioResource::collection($resultado['items'])->additional(['meta' => $resultado['meta']]);
    }

    public function store(CrearConteoRequest $request, CrearConteo $crear): ConteoInventarioResource
    {
        return new ConteoInventarioResource($crear->ejecutar($request->toDto()));
    }

    public function show(Request $request, ConteoInventario $conteo, ConsultarConteo $conteos): ConteoInventarioResource
    {
        return new ConteoInventarioResource($conteos->ejecutar($this->usuario($request), $conteo->ulid));
    }

    public function revision(Request $request, ConteoInventario $conteo, RevisarConteo $revisar): RevisionConteoResource
    {
        return new RevisionConteoResource($revisar->ejecutar($this->usuario($request), $conteo->ulid));
    }

    public function capturar(CapturarConteoRequest $request, ConteoInventario $conteo, CapturarLineasConteo $capturar): ConteoInventarioResource
    {
        return new ConteoInventarioResource($capturar->ejecutar($this->usuario($request), $conteo->ulid, $request->toDto()));
    }

    public function aplicar(Request $request, ConteoInventario $conteo, AplicarConteo $aplicar): ConteoInventarioResource
    {
        return new ConteoInventarioResource($aplicar->ejecutar($this->usuario($request), $conteo->ulid));
    }

    public function cancelar(Request $request, ConteoInventario $conteo, CancelarConteo $cancelar): ConteoInventarioResource
    {
        return new ConteoInventarioResource($cancelar->ejecutar($this->usuario($request), $conteo->ulid));
    }

    public function noContadosACero(Request $request, ConteoInventario $conteo, CapturarLineasConteo $capturar): ConteoInventarioResource
    {
        return new ConteoInventarioResource($capturar->noContadosACero($this->usuario($request), $conteo->ulid));
    }

    private function usuario(Request $request): Usuario
    {
        $usuario = $request->user();
        abort_unless($usuario instanceof Usuario, 401);

        return $usuario;
    }
}
