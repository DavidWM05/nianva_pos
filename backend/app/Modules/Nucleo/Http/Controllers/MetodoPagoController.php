<?php

namespace App\Modules\Nucleo\Http\Controllers;

use App\Aplicacion\Nucleo\OrdenarMetodosPago;
use App\Http\Controllers\Controller;
use App\Modules\Nucleo\Http\Requests\GuardarMetodoPagoRequest;
use App\Modules\Nucleo\Http\Requests\OrdenarMetodosPagoRequest;
use App\Modules\Nucleo\Http\Resources\MetodoPagoResource;
use App\Modules\Nucleo\Models\MetodoPago;
use App\Modules\Nucleo\Models\OrdenMetodoPago;
use App\Modules\Nucleo\Services\TenantContext;
use App\Modules\Nucleo\Support\GuardasDeRecurso;
use App\Modules\Nucleo\Support\Listado;
use Dedoc\Scramble\Attributes\QueryParameter;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/**
 * CRUD completo (Fase C). `?solo_activos=1` preserva el contrato original
 * (lista plana sin paginar) para el selector de metodo de pago del
 * formulario de venta -- ver MetodoPagoService.listar() en el frontend.
 *
 * tenant_id NULL = catalogo global sembrado (Efectivo/Tarjeta/
 * Transferencia, ver MetodosPagoSeeder) -- visible para todos los
 * tenants via TenantScope, pero NUNCA editable/desactivable por un
 * tenant normal (solo un superadmin), aunque tenga el permiso
 * metodos_pago.editar/eliminar: ver GuardasDeRecurso::metodoPagoGlobal(). store()
 * siempre crea con el tenant_id del usuario actual, nunca uno global.
 */
class MetodoPagoController extends Controller
{
    private const CAMPOS_ORDENABLES = ['nombre', 'tipo'];

    #[QueryParameter('page', type: 'integer', description: 'Pagina solicitada.')]
    #[QueryParameter('rows', type: 'integer', description: 'Filas por pagina (1 a 100).')]
    #[QueryParameter('q', type: 'string', description: 'Busca por nombre.')]
    #[QueryParameter('filtro_nombre', type: 'string', description: 'Nombre.')]
    #[QueryParameter('filtro_tipo', type: 'string', description: 'Tipo de metodo de pago.')]
    #[QueryParameter('filtro_activo', type: 'string', description: 'Activo (1), inactivo (0); vacio para todos.')]
    #[QueryParameter('sort_field', type: 'string', description: 'Campo de orden: nombre o tipo.')]
    #[QueryParameter('sort_order', type: 'string', description: 'Direccion del orden: asc o desc.')]
    public function index(Request $request)
    {
        if ($request->boolean('solo_activos')) {
            return response()->json([
                'data' => $this->activosEnOrden()->map(fn (MetodoPago $metodo) => [
                    'id' => (int) $metodo->getKey(),
                    'nombre' => (string) $metodo->getAttribute('nombre'),
                    /** @var 'efectivo'|'tarjeta'|'transferencia'|'digital'|'otro' */
                    'tipo' => $metodo->getAttribute('tipo'),
                ]),
            ]);
        }

        $listado = Listado::aplicar(
            $request,
            MetodoPago::query(),
            [
                'campos_ordenables' => self::CAMPOS_ORDENABLES,
                'orden_por_defecto' => 'nombre',
                'filtros' => ['nombre' => 'like', 'tipo' => '=', 'activo' => '='],
                'filtros_por_defecto' => ['activo' => true],
                'busqueda' => ['nombre'],
            ],
            $this->permisosDe($request),
        );

        return MetodoPagoResource::collection($listado['items'])->additional(['meta' => $listado['meta']]);
    }

    public function show(Request $request, MetodoPago $metodoPago)
    {
        return response()->json([
            'data' => new MetodoPagoResource($metodoPago),
            'meta' => ['permisos' => $this->permisosDe($request)],
        ]);
    }

    public function store(GuardarMetodoPagoRequest $request)
    {
        $dto = $request->toDto();

        $metodoPago = MetodoPago::create([
            'tenant_id' => app(TenantContext::class)->id(),
            'nombre' => $dto->nombre,
            'tipo' => $dto->tipo,
            'incluir_en_financiero' => $dto->incluirEnFinanciero,
            'activo' => true,
        ]);

        return (new MetodoPagoResource($metodoPago))->response()->setStatusCode(201);
    }

    public function update(GuardarMetodoPagoRequest $request, MetodoPago $metodoPago)
    {
        $dto = $request->toDto();

        $metodoPago->update([
            'nombre' => $dto->nombre,
            'tipo' => $dto->tipo,
            'incluir_en_financiero' => $dto->incluirEnFinanciero,
        ]);

        return new MetodoPagoResource($metodoPago);
    }

    /**
     * D27: el negocio ordena sus métodos de cobro (también los globales). Devuelve la lista
     * activa ya en ese orden.
     */
    public function ordenar(OrdenarMetodosPagoRequest $request, OrdenarMetodosPago $accion): AnonymousResourceCollection
    {
        $accion->ejecutar((int) app(TenantContext::class)->id(), $request->toDto());

        return MetodoPagoResource::collection($this->activosEnOrden());
    }

    public function desactivar(Request $request, MetodoPago $metodoPago)
    {
        GuardasDeRecurso::metodoPagoGlobal($metodoPago, $request->user());

        $metodoPago->update(['activo' => false]);

        return new MetodoPagoResource($metodoPago);
    }

    /**
     * D27: sin filas en metodos_pago_orden, por nombre como antes; con filas, primero los
     * ordenados y al final los demás, por nombre (el sort de PHP es estable).
     *
     * @return Collection<int, MetodoPago>
     */
    private function activosEnOrden(): Collection
    {
        $metodos = MetodoPago::where('activo', true)->orderBy('nombre')->get();
        $orden = OrdenMetodoPago::query()->pluck('orden', 'metodo_pago_id');

        return $orden->isEmpty() ? $metodos : $metodos
            ->sortBy(fn (MetodoPago $metodo) => [$orden->has($metodo->id) ? 0 : 1, $orden->get($metodo->id)])
            ->values();
    }

    /**
     * @return array{crear: bool, editar: bool, eliminar: bool}
     */
    private function permisosDe(Request $request): array
    {
        $usuario = $request->user();

        return [
            'crear' => $usuario->tienePermiso('metodos_pago.crear'),
            'editar' => $usuario->tienePermiso('metodos_pago.editar'),
            'eliminar' => $usuario->tienePermiso('metodos_pago.eliminar'),
        ];
    }
}
