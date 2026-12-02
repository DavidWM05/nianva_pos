<?php

namespace App\Modules\Inventario\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Inventario\Http\Requests\GuardarDepartamentoRequest;
use App\Modules\Inventario\Http\Resources\DepartamentoResource;
use App\Modules\Inventario\Models\Departamento;
use App\Modules\Nucleo\Services\TenantContext;
use App\Modules\Nucleo\Support\Listado;
use Dedoc\Scramble\Attributes\QueryParameter;
use Illuminate\Http\Request;

/**
 * Ver CategoriaController -- mismo criterio exacto (CRUD completo, mismo
 * namespace de permisos inventario.*, mismo `?solo_activos=1` para
 * preservar el selector de ProductoFormComponent).
 */
class DepartamentoController extends Controller
{
    #[QueryParameter('page', type: 'integer', description: 'Pagina solicitada.')]
    #[QueryParameter('rows', type: 'integer', description: 'Filas por pagina (1 a 100).')]
    #[QueryParameter('q', type: 'string', description: 'Busca por nombre.')]
    #[QueryParameter('filtro_nombre', type: 'string', description: 'Nombre.')]
    #[QueryParameter('filtro_activo', type: 'string', description: 'Activo (1), inactivo (0); vacio para todos.')]
    #[QueryParameter('sort_field', type: 'string', description: 'Campo de orden: nombre o created_at.')]
    #[QueryParameter('sort_order', type: 'string', description: 'Direccion del orden: asc o desc.')]
    public function index(Request $request)
    {
        if ($request->boolean('solo_activos')) {
            return response()->json([
                'data' => Departamento::where('activo', true)->orderBy('nombre')->get(['id', 'nombre']),
            ]);
        }

        $listado = Listado::aplicar(
            $request,
            Departamento::query(),
            [
                'campos_ordenables' => ['nombre', 'created_at'],
                'orden_por_defecto' => 'nombre',
                'filtros' => ['nombre' => 'like', 'activo' => '='],
                'filtros_por_defecto' => ['activo' => true],
                'busqueda' => ['nombre'],
            ],
            $this->permisosDe($request),
        );

        return DepartamentoResource::collection($listado['items'])->additional(['meta' => $listado['meta']]);
    }

    public function show(Request $request, Departamento $departamento)
    {
        return response()->json([
            'data' => new DepartamentoResource($departamento),
            'meta' => ['permisos' => $this->permisosDe($request)],
        ]);
    }

    public function store(GuardarDepartamentoRequest $request)
    {
        $datos = $request->toDto()->datosPresentes();
        $datos['tenant_id'] = app(TenantContext::class)->id();
        $datos['activo'] = true;

        $departamento = Departamento::create($datos);

        return (new DepartamentoResource($departamento))->response()->setStatusCode(201);
    }

    public function update(GuardarDepartamentoRequest $request, Departamento $departamento)
    {
        $departamento->update($request->toDto()->datosPresentes());

        return new DepartamentoResource($departamento);
    }

    public function desactivar(Departamento $departamento)
    {
        $departamento->update(['activo' => false]);

        return new DepartamentoResource($departamento);
    }

    /**
     * @return array{crear: bool, editar: bool, eliminar: bool}
     */
    private function permisosDe(Request $request): array
    {
        $usuario = $request->user();

        return [
            'crear' => $usuario->tienePermiso('inventario.crear'),
            'editar' => $usuario->tienePermiso('inventario.editar'),
            'eliminar' => $usuario->tienePermiso('inventario.eliminar'),
        ];
    }
}
