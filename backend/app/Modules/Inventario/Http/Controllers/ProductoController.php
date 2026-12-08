<?php

namespace App\Modules\Inventario\Http\Controllers;

use App\Aplicacion\Inventario\CambiarTipoProducto;
use App\Aplicacion\Inventario\CrearProductoRapido;
use App\Http\Controllers\Controller;
use App\Modules\Inventario\Http\Requests\AltaRapidaProductoRequest;
use App\Modules\Inventario\Http\Requests\GuardarProductoRequest;
use App\Modules\Inventario\Http\Resources\ProductoRapidoResource;
use App\Modules\Inventario\Http\Resources\ProductoResource;
use App\Modules\Inventario\Models\InventarioStock;
use App\Modules\Inventario\Models\Producto;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Services\TenantContext;
use App\Modules\Nucleo\Support\Listado;
use Dedoc\Scramble\Attributes\QueryParameter;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Segundo modulo real conectado al shell (ver Crm\Http\Controllers\ClienteController
 * para el mismo patron: paginacion pensada para DataTableLazyEvent,
 * permisos efectivos en el meta de la respuesta, "desactivar" nunca
 * DELETE fisico).
 */
class ProductoController extends Controller
{
    private const CAMPOS_ORDENABLES = ['nombre', 'precio_venta', 'stock_total', 'created_at'];

    #[QueryParameter('page', type: 'integer', description: 'Pagina solicitada.')]
    #[QueryParameter('rows', type: 'integer', description: 'Filas por pagina (1 a 100).')]
    #[QueryParameter('q', type: 'string', description: 'Busca por nombre, codigo de barras/SKU o atributo de la variante.')]
    #[QueryParameter('sort_field', type: 'string', description: 'Campo de orden: nombre, precio_venta, stock_total o created_at.')]
    #[QueryParameter('sort_order', type: 'string', description: 'Direccion del orden: asc o desc.')]
    #[QueryParameter('filtro_nombre', type: 'string', description: 'Nombre o valor de atributo de la variante.')]
    #[QueryParameter('filtro_activo', type: 'string', description: 'Activo (1) o inactivo (0); vacio para todos.')]
    #[QueryParameter('filtro_categoria_id', type: 'integer', description: 'Categoria del tenant.')]
    #[QueryParameter('filtro_departamento_id', type: 'integer', description: 'Departamento del tenant.')]
    #[QueryParameter('filtro_precio_venta_min', type: 'float', description: 'Precio de venta minimo.')]
    #[QueryParameter('filtro_precio_venta_max', type: 'float', description: 'Precio de venta maximo.')]
    #[QueryParameter('filtro_con_existencia', type: 'boolean', description: 'Solo productos con existencia.')]
    #[QueryParameter('filtro_agotados', type: 'boolean', description: 'Solo productos agotados.')]
    public function index(Request $request)
    {
        $query = Producto::query()
            ->select('productos.*')
            // Suma de inventario_stock a traves de sus variantes -- se
            // puede calcular en el backend con una subquery correlacionada
            // en vez de N+1 o traer todo a PHP; SUM+COALESCE evita null
            // cuando el producto no tiene ninguna fila de stock todavia.
            ->selectSub(
                InventarioStock::query()
                    ->join('producto_variantes', 'producto_variantes.id', '=', 'inventario_stock.variante_id')
                    ->whereColumn('producto_variantes.producto_id', 'productos.id')
                    ->selectRaw('COALESCE(SUM(inventario_stock.stock_actual), 0)'),
                'stock_total',
            )
            ->with(['categoria:id,nombre', 'departamento:id,nombre']);

        $listado = Listado::aplicar(
            $request,
            $query,
            [
                'campos_ordenables' => self::CAMPOS_ORDENABLES,
                'orden_por_defecto' => 'nombre',
                'filtros' => [
                    'nombre' => [
                        'operador' => 'like',
                        'columnas' => ['nombre'],
                        'relaciones' => [
                            // ARQ-07: tambien por el valor de atributo de alguna variante ("M", "Rojo", "1/2 pulgada").
                            ['relacion' => 'variantes.valoresAtributo.valor', 'columna' => 'valor'],
                        ],
                    ],
                    'activo' => '=',
                    'categoria_id' => ['operador' => 'relacion', 'tabla' => 'categorias'],
                    'departamento_id' => ['operador' => 'relacion', 'tabla' => 'departamentos'],
                    'precio_venta' => ['operador' => 'rango'],
                ],
                'busqueda' => [
                    'nombre',
                    ['relacion' => 'variantes', 'columna' => 'codigo_barras'],
                    ['relacion' => 'variantes.valoresAtributo.valor', 'columna' => 'valor'],
                ],
                'filtros_por_defecto' => ['activo' => true],
                'alcances' => [
                    'con_existencia' => [
                        'parametro' => 'filtro_con_existencia',
                        'aplicar' => fn (Builder $consulta) => $consulta->where('productos.tipo', 'inventariable')->whereHas(
                            'variantes.stock',
                            fn (Builder $stock) => $stock->where('stock_actual', '>', 0),
                        ),
                    ],
                    'agotados' => [
                        'parametro' => 'filtro_agotados',
                        'aplicar' => fn (Builder $consulta) => $consulta->where('productos.tipo', 'inventariable')->whereDoesntHave(
                            'variantes.stock',
                            fn (Builder $stock) => $stock->where('stock_actual', '>', 0),
                        ),
                    ],
                ],
            ],
            $this->permisosDe($request),
        );

        return ProductoResource::collection($listado['items'])->additional(['meta' => $listado['meta']]);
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

    public function show(Request $request, Producto $producto)
    {
        $relaciones = [
            'categoria:id,nombre',
            'departamento:id,nombre',
            'variantes.valoresAtributo.valor.atributo',
        ];

        // Una sola carga: un segundo load('variantes...') reemplaza las variantes y pierde sus atributos.
        if ($producto->tipo !== 'servicio') {
            $relaciones[] = 'variantes.stock.sucursal:id,nombre';
        }

        $producto->load($relaciones);

        $usuario = $request->user();

        return response()->json([
            'data' => new ProductoResource($producto),
            'meta' => [
                'permisos' => [
                    'crear' => $usuario->tienePermiso('inventario.crear'),
                    'editar' => $usuario->tienePermiso('inventario.editar'),
                    'eliminar' => $usuario->tienePermiso('inventario.eliminar'),
                    // Gate del boton "Registrar compra" (ver CompraController)
                    // -- permiso dedicado, no inventario.crear: dar de alta un
                    // producto y meterle stock son acciones distintas.
                    'compras_crear' => $usuario->tienePermiso('compras.crear'),
                ],
            ],
        ]);
    }

    public function store(GuardarProductoRequest $request)
    {
        $datos = $request->toDto()->datosPresentes();
        $datos['tenant_id'] = app(TenantContext::class)->id();
        $datos['activo'] = true;

        $producto = Producto::create($datos)->refresh();

        return (new ProductoResource($producto))->response()->setStatusCode(201);
    }

    /** D4: alta rápida desde el TPV o la compra, con la existencia en tienda opcional (D15–D17). */
    public function rapido(AltaRapidaProductoRequest $request, CrearProductoRapido $crear): JsonResponse
    {
        $usuario = $request->user();
        abort_unless($usuario instanceof Usuario, 401);

        return (new ProductoRapidoResource($crear->ejecutar($usuario, $request->toDto())))->response()->setStatusCode(201);
    }

    public function update(GuardarProductoRequest $request, Producto $producto, CambiarTipoProducto $cambiarTipoProducto)
    {
        $producto = $cambiarTipoProducto->ejecutar($producto, $request->toDto());

        return new ProductoResource($producto);
    }

    /** Soft: nunca DELETE fisico -- solo apaga `activo` (ver Cliente::desactivar()). */
    public function desactivar(Producto $producto)
    {
        $producto->update(['activo' => false]);

        return new ProductoResource($producto);
    }
}
