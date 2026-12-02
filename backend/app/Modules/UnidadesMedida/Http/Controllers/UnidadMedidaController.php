<?php

namespace App\Modules\UnidadesMedida\Http\Controllers;

use App\Aplicacion\UnidadesMedida\ActualizarUnidadMedida;
use App\Aplicacion\UnidadesMedida\CrearUnidadMedida;
use App\Aplicacion\UnidadesMedida\EliminarUnidadMedida;
use App\Http\Controllers\Controller;
use App\Modules\Nucleo\Support\Listado;
use App\Modules\UnidadesMedida\Http\Requests\GuardarUnidadMedidaRequest;
use App\Modules\UnidadesMedida\Http\Resources\UnidadMedidaResource;
use App\Modules\UnidadesMedida\Models\UnidadMedida;
use Dedoc\Scramble\Attributes\QueryParameter;
use Illuminate\Http\Request;

class UnidadMedidaController extends Controller
{
    private const CAMPOS_ORDENABLES = ['id', 'nombre', 'abreviatura', 'tipo', 'created_at'];

    #[QueryParameter('page', type: 'integer', description: 'Pagina solicitada.')]
    #[QueryParameter('rows', type: 'integer', description: 'Filas por pagina (1 a 100).')]
    #[QueryParameter('q', type: 'string', description: 'Busca por nombre o abreviatura.')]
    #[QueryParameter('filtro_tipo', type: 'string', description: 'Tipo: entero o fraccionario.')]
    #[QueryParameter('filtro_activo', type: 'string', description: 'Activo (1), inactivo (0); vacio para todas.')]
    #[QueryParameter('sort_field', type: 'string', description: 'Campo de orden.')]
    #[QueryParameter('sort_order', type: 'string', description: 'Direccion del orden: asc o desc.')]
    public function index(Request $request)
    {
        $listado = Listado::aplicar(
            $request,
            UnidadMedida::query(),
            [
                'campos_ordenables' => self::CAMPOS_ORDENABLES,
                'orden_por_defecto' => 'nombre',
                'filtros' => ['tipo' => '=', 'activo' => '='],
                'filtros_por_defecto' => ['activo' => true],
                'busqueda' => ['nombre', 'abreviatura'],
            ],
            [],
        );

        return UnidadMedidaResource::collection($listado['items'])->additional(['meta' => $listado['meta']]);
    }

    public function store(GuardarUnidadMedidaRequest $request, CrearUnidadMedida $action)
    {
        $usuario = $request->user();

        if ($usuario === null) {
            abort(401);
        }

        $unidad = $action->ejecutar($request->toDto(), (int) $usuario->getAttribute('tenant_id'));

        return (new UnidadMedidaResource($unidad))->response()->setStatusCode(201);
    }

    public function update(GuardarUnidadMedidaRequest $request, int $id, ActualizarUnidadMedida $action)
    {
        $unidad = $action->ejecutar($request->toDto(), $id);

        return new UnidadMedidaResource($unidad);
    }

    public function destroy(int $id, EliminarUnidadMedida $action)
    {
        $action->ejecutar($id);

        return response()->json(['message' => 'Unidad de medida eliminada correctamente.']);
    }
}
