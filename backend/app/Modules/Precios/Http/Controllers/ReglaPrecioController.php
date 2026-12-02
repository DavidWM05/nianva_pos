<?php

namespace App\Modules\Precios\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Nucleo\Services\TenantContext;
use App\Modules\Nucleo\Support\Listado;
use App\Modules\Precios\Http\Requests\GuardarReglaPrecioRequest;
use App\Modules\Precios\Http\Resources\ReglaPrecioResource;
use App\Modules\Precios\Models\ReglaPrecio;
use App\Modules\Precios\Support\AlcancesVigencia;
use Dedoc\Scramble\Attributes\QueryParameter;
use Illuminate\Http\Request;

/**
 * Tercer modulo real conectado al shell (ver Crm\ClienteController /
 * Inventario\ProductoController para el mismo esquema). show() usa el
 * mismo permiso de lectura que index() (reglas_precio.ver) -- no hay uno
 * mas granular para "ver una regla puntual".
 */
class ReglaPrecioController extends Controller
{
    private const CAMPOS_ORDENABLES = ['nombre', 'fecha_inicio', 'fecha_fin', 'created_at'];

    #[QueryParameter('page', type: 'integer', description: 'Pagina solicitada.')]
    #[QueryParameter('rows', type: 'integer', description: 'Filas por pagina (1 a 100).')]
    #[QueryParameter('q', type: 'string', description: 'Busca por nombre.')]
    #[QueryParameter('filtro_nombre', type: 'string', description: 'Nombre.')]
    #[QueryParameter('filtro_tipo', type: 'string', description: 'Tipo de regla.')]
    #[QueryParameter('filtro_activo', type: 'string', description: 'Activa (1), inactiva (0); vacio para todas.')]
    #[QueryParameter('filtro_vigencia', type: 'string', description: 'vigentes, vencidos o futuros.')]
    #[QueryParameter('filtro_categoria_id', type: 'integer', description: 'Categoria.')]
    #[QueryParameter('sort_field', type: 'string', description: 'Campo de orden.')]
    #[QueryParameter('sort_order', type: 'string', description: 'Direccion del orden: asc o desc.')]
    public function index(Request $request)
    {
        $listado = Listado::aplicar(
            $request,
            ReglaPrecio::query()->with(['categoria:id,nombre', 'producto:id,nombre', 'variante:id,producto_id', 'variante.producto:id,nombre', 'variante.valoresAtributo.valor.atributo']),
            [
                'campos_ordenables' => self::CAMPOS_ORDENABLES,
                'orden_por_defecto' => 'nombre',
                'filtros' => [
                    'nombre' => 'like',
                    'tipo' => '=',
                    'activo' => '=',
                    'categoria_id' => [
                        'operador' => 'relacion',
                        'tabla' => 'categorias',
                        'relacion' => 'categoria',
                        'columna' => 'id',
                    ],
                ],
                'filtros_por_defecto' => ['activo' => true],
                'busqueda' => ['nombre'],
                'alcances' => AlcancesVigencia::para('vigencia'),
            ],
            $this->permisosDe($request, 'reglas_precio'),
        );

        return ReglaPrecioResource::collection($listado['items'])->additional(['meta' => $listado['meta']]);
    }

    public function show(Request $request, ReglaPrecio $regla)
    {
        $regla->load(['categoria:id,nombre', 'producto:id,nombre', 'variante:id,producto_id', 'variante.producto:id,nombre', 'variante.valoresAtributo.valor.atributo']);

        return response()->json([
            'data' => new ReglaPrecioResource($regla),
            'meta' => ['permisos' => $this->permisosDe($request, 'reglas_precio')],
        ]);
    }

    public function store(GuardarReglaPrecioRequest $request)
    {
        $datos = $request->toDto()->datos();
        $datos['tenant_id'] = app(TenantContext::class)->id();
        $datos['activo'] = true;

        $regla = ReglaPrecio::create($datos);
        $regla->load(['categoria:id,nombre', 'producto:id,nombre', 'variante:id,producto_id', 'variante.producto:id,nombre', 'variante.valoresAtributo.valor.atributo']);

        return (new ReglaPrecioResource($regla))->response()->setStatusCode(201);
    }

    public function update(GuardarReglaPrecioRequest $request, ReglaPrecio $regla)
    {
        $regla->update($request->toDto()->datos());
        $regla->load(['categoria:id,nombre', 'producto:id,nombre', 'variante:id,producto_id', 'variante.producto:id,nombre', 'variante.valoresAtributo.valor.atributo']);

        return new ReglaPrecioResource($regla);
    }

    public function desactivar(ReglaPrecio $regla)
    {
        $regla->update(['activo' => false]);

        return new ReglaPrecioResource($regla);
    }

    /**
     * @return array{crear: bool, editar: bool, eliminar: bool}
     */
    private function permisosDe(Request $request, string $modulo): array
    {
        $usuario = $request->user();

        return [
            'crear' => $usuario->tienePermiso("{$modulo}.crear"),
            'editar' => $usuario->tienePermiso("{$modulo}.editar"),
            'eliminar' => $usuario->tienePermiso("{$modulo}.eliminar"),
        ];
    }
}
