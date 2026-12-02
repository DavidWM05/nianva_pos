<?php

namespace App\Modules\Delivery\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Delivery\Http\Requests\AsignarRepartidorRequest;
use App\Modules\Delivery\Http\Requests\CambiarEstadoPedidoRequest;
use App\Modules\Delivery\Http\Requests\CrearPedidoRequest;
use App\Modules\Delivery\Http\Resources\PedidoResource;
use App\Modules\Delivery\Models\Pedido;
use App\Modules\Delivery\Services\PedidoService;
use App\Modules\Nucleo\Support\Listado;
use Dedoc\Scramble\Attributes\QueryParameter;
use Illuminate\Http\Request;

class PedidoController extends Controller
{
    private const CAMPOS_ORDENABLES = ['id', 'created_at', 'costo_delivery'];

    #[QueryParameter('page', type: 'integer', description: 'Pagina solicitada.')]
    #[QueryParameter('rows', type: 'integer', description: 'Filas por pagina (1 a 100).')]
    #[QueryParameter('q', type: 'string', description: 'Busca por numero de pedido o cliente.')]
    #[QueryParameter('filtro_estado', type: 'string', description: 'Estado del pedido.')]
    #[QueryParameter('filtro_repartidor_id', type: 'integer', description: 'Repartidor.')]
    #[QueryParameter('filtro_cliente_id', type: 'string', description: 'Ulid del cliente.')]
    #[QueryParameter('filtro_numero_pedido', type: 'string', description: 'Numero de pedido.')]
    #[QueryParameter('sort_field', type: 'string', description: 'Campo de orden.')]
    #[QueryParameter('sort_order', type: 'string', description: 'Direccion del orden: asc o desc.')]
    public function index(Request $request)
    {
        $listado = Listado::aplicar(
            $request,
            Pedido::query()->with(['cliente:id,ulid,nombre', 'repartidor:id,nombre']),
            [
                'campos_ordenables' => self::CAMPOS_ORDENABLES,
                'orden_por_defecto' => 'id',
                'direccion_por_defecto' => 'desc',
                'filtros' => [
                    'estado' => '=',
                    'repartidor_id' => '=',
                    // DAT-08: el filtro recibe el ulid publicado del cliente.
                    // Correccion (UI19-H6c3): Listado valida el ulid y aplica el whereHas.
                    'cliente_id' => [
                        'operador' => 'relacion',
                        'tabla' => 'clientes',
                        'relacion' => 'cliente',
                        'columna' => 'ulid',
                        'columna_validacion' => 'ulid',
                    ],
                    'numero_pedido' => 'like',
                ],
                'busqueda' => ['numero_pedido', ['relacion' => 'cliente', 'columna' => 'nombre']],
            ],
            $this->permisosDe($request, 'pedidos', ['ver', 'crear', 'cambiar_estado', 'asignar_repartidor']),
        );

        return PedidoResource::collection($listado['items'])->additional(['meta' => $listado['meta']]);
    }

    public function store(CrearPedidoRequest $request, PedidoService $service)
    {
        $usuario = $request->user();

        if ($usuario === null) {
            abort(401);
        }

        $dto = $request->toDto();

        $pedido = $service->crear(
            [
                'tenant_id' => (int) $usuario->getAttribute('tenant_id'),
                'sucursal_id' => $dto->sucursalId,
                'usuario_id' => $usuario->id,
                'cliente_id' => $dto->clienteId,
                'direccion_entrega' => $dto->direccionEntrega,
                'referencia' => $dto->referencia,
                'costo_delivery' => $dto->costoDelivery ?? 0,
                'tiempo_estimado' => $dto->tiempoEstimado,
                'notas' => $dto->notas,
            ],
            $dto->itemsParaServicio(),
        );

        return (new PedidoResource($pedido))->response()->setStatusCode(201);
    }

    public function show(Pedido $pedido)
    {
        $pedido->load(['cliente', 'repartidor', 'items']);

        return new PedidoResource($pedido);
    }

    public function cambiarEstado(CambiarEstadoPedidoRequest $request, int $id, PedidoService $service)
    {
        $pedido = $service->cambiarEstado($id, $request->toDto()->estado);

        return new PedidoResource($pedido);
    }

    public function asignarRepartidor(AsignarRepartidorRequest $request, int $id, PedidoService $service)
    {
        $pedido = $service->asignarRepartidor($id, $request->toDto()->repartidorId);

        return new PedidoResource($pedido);
    }

    /**
     * Un booleano por acción: el OpenAPI lo documenta como objeto, no como lista.
     *
     * @param  list<string>  $acciones
     * @return array<string, bool>
     */
    private function permisosDe(Request $request, string $modulo, array $acciones): array
    {
        $usuario = $request->user();
        $resultado = [];
        foreach ($acciones as $accion) {
            $resultado[$accion] = $usuario->tienePermiso("{$modulo}.{$accion}");
        }

        return $resultado;
    }
}
