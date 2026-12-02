<?php

namespace App\Modules\Inventario\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Inventario\Http\Requests\GuardarCategoriaRequest;
use App\Modules\Inventario\Http\Resources\CategoriaResource;
use App\Modules\Inventario\Models\Categoria;
use App\Modules\Nucleo\Services\TenantContext;
use App\Modules\Nucleo\Support\Listado;
use Dedoc\Scramble\Attributes\QueryParameter;
use Illuminate\Http\Request;

/**
 * CRUD completo (Fase C) -- reutiliza el mismo namespace de permisos que
 * ProductoController/ProveedorController (inventario.ver/crear/editar/
 * eliminar), no uno dedicado "categorias.*": son catalogos del mismo
 * modulo, mismo criterio que ya aplicaba Proveedor.
 *
 * `?solo_activos=1` preserva el contrato ORIGINAL de este endpoint (lista
 * plana {id,nombre}, sin paginar, solo activos) para el selector de
 * ProductoFormComponent -- ver ProductoService.categorias(). Sin ese
 * parametro, index() sirve la lista paginada/filtrable de la pantalla de
 * administracion nueva.
 */
class CategoriaController extends Controller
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
                'data' => Categoria::where('activo', true)->orderBy('nombre')->get(['id', 'nombre']),
            ]);
        }

        $listado = Listado::aplicar(
            $request,
            Categoria::query(),
            [
                'campos_ordenables' => ['nombre', 'created_at'],
                'orden_por_defecto' => 'nombre',
                'filtros' => ['nombre' => 'like', 'activo' => '='],
                'filtros_por_defecto' => ['activo' => true],
                'busqueda' => ['nombre'],
            ],
            $this->permisosDe($request),
        );

        return CategoriaResource::collection($listado['items'])->additional(['meta' => $listado['meta']]);
    }

    public function show(Request $request, Categoria $categoria)
    {
        return response()->json([
            'data' => new CategoriaResource($categoria),
            'meta' => ['permisos' => $this->permisosDe($request)],
        ]);
    }

    public function store(GuardarCategoriaRequest $request)
    {
        $datos = $request->toDto()->datosPresentes();
        $datos['tenant_id'] = app(TenantContext::class)->id();
        $datos['activo'] = true;

        $categoria = Categoria::create($datos);

        return (new CategoriaResource($categoria))->response()->setStatusCode(201);
    }

    public function update(GuardarCategoriaRequest $request, Categoria $categoria)
    {
        $categoria->update($request->toDto()->datosPresentes());

        return new CategoriaResource($categoria);
    }

    public function desactivar(Categoria $categoria)
    {
        $categoria->update(['activo' => false]);

        return new CategoriaResource($categoria);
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
