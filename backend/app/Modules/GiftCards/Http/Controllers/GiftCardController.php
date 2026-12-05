<?php

namespace App\Modules\GiftCards\Http\Controllers;

use App\Aplicacion\GiftCards\CancelarGiftCard;
use App\Aplicacion\GiftCards\EmitirGiftCard;
use App\Aplicacion\GiftCards\RecargarGiftCard;
use App\Aplicacion\Sesion\TerminalDeSesion;
use App\Http\Controllers\Controller;
use App\Modules\GiftCards\Http\Requests\ConsultarSaldoGiftCardRequest;
use App\Modules\GiftCards\Http\Requests\EmitirGiftCardRequest;
use App\Modules\GiftCards\Http\Requests\RecargarGiftCardRequest;
use App\Modules\GiftCards\Http\Resources\GiftCardResource;
use App\Modules\GiftCards\Http\Resources\GiftCardSaldoResource;
use App\Modules\GiftCards\Models\GiftCard;
use App\Modules\GiftCards\Services\GiftCardService;
use App\Modules\Nucleo\Services\TenantContext;
use App\Modules\Nucleo\Support\Listado;
use Dedoc\Scramble\Attributes\QueryParameter;
use Dedoc\Scramble\Attributes\Response;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;

class GiftCardController extends Controller
{
    private const CAMPOS_ORDENABLES = ['id', 'saldo_actual', 'created_at'];

    #[QueryParameter('page', type: 'integer', description: 'Pagina solicitada.')]
    #[QueryParameter('rows', type: 'integer', description: 'Filas por pagina (1 a 100).')]
    #[QueryParameter('q', type: 'string', description: 'Busca por codigo o nombre del cliente.')]
    #[QueryParameter('sort_field', type: 'string', description: 'Campo de orden: id, saldo_actual o created_at.')]
    #[QueryParameter('sort_order', type: 'string', description: 'Direccion del orden: asc o desc.')]
    #[QueryParameter('filtro_cliente_id', type: 'string', description: 'Ulid del cliente.')]
    #[QueryParameter('filtro_estado', type: 'string', description: 'Estado de la gift card; vacio para todas.')]
    #[QueryParameter('filtro_codigo', type: 'string', description: 'Codigo de la gift card.')]
    #[QueryParameter('filtro_con_saldo', type: 'boolean', description: 'Solo gift cards activas con saldo.')]
    #[QueryParameter('filtro_vencidas', type: 'boolean', description: 'Solo gift cards expiradas o activas con fecha vencida.')]
    public function index(Request $request)
    {
        $hoy = now()->toDateString();

        $listado = Listado::aplicar(
            $request,
            GiftCard::query()->with(['cliente:id,ulid,nombre']),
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
                    'codigo' => 'like',
                ],
                'busqueda' => [
                    'codigo',
                    ['relacion' => 'cliente', 'columna' => 'nombre'],
                ],
                'alcances' => [
                    'con_saldo' => [
                        'parametro' => 'filtro_con_saldo',
                        'aplicar' => fn (Builder $consulta) => $consulta
                            ->where('saldo_actual', '>', 0)
                            ->where('estado', 'activa'),
                    ],
                    'vencidas' => [
                        'parametro' => 'filtro_vencidas',
                        'aplicar' => function (Builder $consulta) use ($hoy): void {
                            $consulta->where(function (Builder $subconsulta) use ($hoy): void {
                                $subconsulta->where('estado', 'expirada')
                                    ->orWhere(fn (Builder $activa) => $activa
                                        ->where('estado', 'activa')
                                        ->whereDate('fecha_expiracion', '<', $hoy));
                            });
                        },
                    ],
                ],
            ],
            $this->permisosDe($request, 'gift_cards', ['ver', 'emitir', 'recargar', 'cancelar']),
        );

        return GiftCardResource::collection($listado['items'])->additional(['meta' => $listado['meta']]);
    }

    public function store(EmitirGiftCardRequest $request, EmitirGiftCard $action)
    {
        $dto = $request->toDto();

        $giftCard = $action->ejecutar($dto, (int) app(TenantContext::class)->id());

        return (new GiftCardResource($giftCard))->response()->setStatusCode(201);
    }

    #[QueryParameter('codigo', description: 'Código de la Gift Card.', required: true)]
    #[Response(status: 404, description: 'Saldo no disponible para el código indicado.', type: "array{message: string, error_code: 'gift_card_saldo_no_disponible'}")]
    #[Response(status: 429, description: 'Límite de 10 consultas de saldo por minuto y usuario.', type: "array{message: string, error_code: 'demasiadas_solicitudes'}")]
    public function saldo(ConsultarSaldoGiftCardRequest $request, GiftCardService $giftCards): GiftCardSaldoResource
    {
        return new GiftCardSaldoResource($giftCards->consultarSaldo($request->toDto()));
    }

    public function show(GiftCard $giftCard)
    {
        $giftCard->load(['cliente', 'recargas.usuario']);

        return new GiftCardResource($giftCard);
    }

    /**
     * DAT-08: la ruta resuelve la tarjeta por ulid (binding); la Action sigue recibiendo el id
     * interno y bloqueando por él.
     */
    public function recargar(RecargarGiftCardRequest $request, GiftCard $giftCard, RecargarGiftCard $action, TerminalDeSesion $terminalDeSesion)
    {
        $usuario = $request->user();

        if ($usuario === null) {
            abort(401);
        }

        $giftCard = $action->ejecutar($request->toDto(), (int) $giftCard->getKey(), $usuario, $terminalDeSesion->actual($usuario, $request->hasSession() ? $request->session() : null));

        return new GiftCardResource($giftCard);
    }

    public function cancelar(GiftCard $giftCard, CancelarGiftCard $action)
    {
        $action->ejecutar((int) $giftCard->getKey());

        return response()->json(['message' => 'Gift Card cancelada correctamente.']);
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
