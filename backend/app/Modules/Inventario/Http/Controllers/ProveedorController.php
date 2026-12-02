<?php

namespace App\Modules\Inventario\Http\Controllers;

use App\Aplicacion\Inventario\DesactivarProveedor;
use App\Http\Controllers\Controller;
use App\Modules\Inventario\Http\Requests\CrearProveedorRequest;
use App\Modules\Inventario\Http\Resources\ProveedorResource;
use App\Modules\Inventario\Models\Proveedor;
use App\Modules\Nucleo\Services\TenantContext;
use App\Modules\Nucleo\Support\Listado;
use Dedoc\Scramble\Attributes\QueryParameter;
use Illuminate\Http\Request;

/**
 * Catalogo de apoyo simple a proposito, mismo criterio que
 * CategoriaController/DepartamentoController -- pero SI necesita store()
 * (a diferencia de esos dos): proveedor_id es obligatorio para registrar
 * una compra (ver CompraController/InventarioService::registrarCompra())
 * y, antes de este controller, no existia ningun lugar del sistema donde
 * pudiera crearse un proveedor.
 */
class ProveedorController extends Controller
{
    #[QueryParameter('page', type: 'integer', description: 'Pagina solicitada.')]
    #[QueryParameter('rows', type: 'integer', description: 'Filas por pagina (1 a 100).')]
    #[QueryParameter('q', type: 'string', description: 'Busca por razon social, RFC o telefono.')]
    #[QueryParameter('filtro_activo', type: 'string', description: 'Activo (1), inactivo (0); vacio para todos.')]
    #[QueryParameter('sort_field', type: 'string', description: 'Campo de orden: razon_social.')]
    #[QueryParameter('sort_order', type: 'string', description: 'Direccion del orden: asc o desc.')]
    public function index(Request $request)
    {
        $claves = array_keys($request->query->all());
        $tieneParametrosDeListado = collect($claves)->contains(
            fn (string $clave): bool => in_array($clave, ['page', 'rows', 'sort_field', 'sort_order', 'q'], true)
                || str_starts_with($clave, 'filtro_'),
        );

        // Compatibilidad: el selector de proveedor de Compras, CxP y Prestamos
        // pide sin parametros (o con solo_activos) y espera la lista plana
        // historica de activos, no la pagina de la pantalla de administracion.
        if (! $tieneParametrosDeListado || $request->boolean('solo_activos')) {
            return ProveedorResource::collection(
                Proveedor::query()->where('activo', true)->orderBy('razon_social')->get(),
            );
        }

        $listado = Listado::aplicar(
            $request,
            Proveedor::query(),
            [
                'campos_ordenables' => ['razon_social'],
                'orden_por_defecto' => 'razon_social',
                'filtros' => ['activo' => '='],
                'filtros_por_defecto' => ['activo' => true],
                'busqueda' => ['razon_social', 'rfc', 'telefono'],
            ],
            [],
        );

        return ProveedorResource::collection($listado['items'])->additional(['meta' => $listado['meta']]);
    }

    public function store(CrearProveedorRequest $request)
    {
        $datos = $request->toDto()->datos();
        $datos['tenant_id'] = app(TenantContext::class)->id();
        $datos['activo'] = true;

        $proveedor = Proveedor::create($datos);

        return response()->json(['data' => $proveedor->only(['id', 'razon_social'])], 201);
    }

    /** Soft: nunca DELETE fisico -- solo apaga `activo` (DAT-10, ver DesactivarProveedor). */
    public function desactivar(Proveedor $proveedor, DesactivarProveedor $action): ProveedorResource
    {
        return new ProveedorResource($action->ejecutar($proveedor));
    }
}
