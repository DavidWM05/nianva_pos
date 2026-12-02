<?php

namespace App\Modules\NotasCredito\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Crm\Models\Cliente;
use App\Modules\NotasCredito\Http\Resources\NotaCreditoResource;
use App\Modules\NotasCredito\Models\NotaCredito;
use App\Modules\NotasCredito\Services\NotaCreditoService;
use App\Modules\Nucleo\Support\Listado;
use Dedoc\Scramble\Attributes\QueryParameter;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;

class NotaCreditoController extends Controller
{
    private const CAMPOS_ORDENABLES = ['id', 'monto_original', 'saldo_disponible', 'created_at'];

    #[QueryParameter('page', type: 'integer', description: 'Pagina solicitada.')]
    #[QueryParameter('rows', type: 'integer', description: 'Filas por pagina (1 a 100).')]
    #[QueryParameter('q', type: 'string', description: 'Busca por cliente o folio de la devolucion de origen.')]
    #[QueryParameter('sort_field', type: 'string', description: 'Campo de orden: id, monto_original, saldo_disponible o created_at.')]
    #[QueryParameter('sort_order', type: 'string', description: 'Direccion del orden: asc o desc.')]
    #[QueryParameter('filtro_cliente_id', type: 'string', description: 'Ulid del cliente.')]
    #[QueryParameter('filtro_estado', type: 'string', description: 'Estado de la nota; vacio para todos.')]
    #[QueryParameter('filtro_con_saldo', type: 'boolean', description: 'Solo notas activas o usadas parcialmente con saldo.')]
    #[QueryParameter('filtro_vencidas', type: 'boolean', description: 'Solo notas expiradas o con fecha de expiracion pasada.')]
    public function index(Request $request)
    {
        $hoy = now()->toDateString();

        $listado = Listado::aplicar(
            $request,
            NotaCredito::query()->with(['cliente:id,ulid,nombre', 'devolucion:id,ulid,folio']),
            [
                'campos_ordenables' => self::CAMPOS_ORDENABLES,
                'orden_por_defecto' => 'id',
                'direccion_por_defecto' => 'desc',
                'filtros' => [
                    // DAT-08: el filtro recibe el ulid publicado del cliente.
                    // Correccion (UI19-H6c2b): Listado valida el ulid y aplica el whereHas.
                    'cliente_id' => [
                        'operador' => 'relacion',
                        'tabla' => 'clientes',
                        'relacion' => 'cliente',
                        'columna' => 'ulid',
                        'columna_validacion' => 'ulid',
                    ],
                    'estado' => '=',
                ],
                'busqueda' => [
                    ['relacion' => 'devolucion', 'columna' => 'folio'],
                    ['relacion' => 'cliente', 'columna' => 'nombre'],
                ],
                'alcances' => [
                    'con_saldo' => [
                        'parametro' => 'filtro_con_saldo',
                        'aplicar' => fn (Builder $consulta) => $consulta
                            ->where('saldo_disponible', '>', 0)
                            ->whereIn('estado', ['activa', 'usada_parcial']),
                    ],
                    'vencidas' => [
                        'parametro' => 'filtro_vencidas',
                        'aplicar' => function (Builder $consulta) use ($hoy): void {
                            $consulta->where(function (Builder $subconsulta) use ($hoy): void {
                                $subconsulta->where('estado', 'expirada')
                                    ->orWhere(fn (Builder $vigente) => $vigente
                                        ->whereIn('estado', ['activa', 'usada_parcial'])
                                        ->whereDate('fecha_expiracion', '<', $hoy));
                            });
                        },
                    ],
                ],
            ],
            $this->permisosDe($request, 'notas_credito', ['ver']),
        );

        return NotaCreditoResource::collection($listado['items'])->additional(['meta' => $listado['meta']]);
    }

    public function show(NotaCredito $notaCredito)
    {
        $notaCredito->load(['cliente', 'devolucion', 'usos.venta']);

        return new NotaCreditoResource($notaCredito);
    }

    public function activasPorCliente(Cliente $cliente, NotaCreditoService $service)
    {
        $notas = $service->obtenerActivasPorCliente($cliente->id)->load('devolucion:id,ulid,folio');

        return response()->json(['data' => NotaCreditoResource::collection($notas)]);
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
