<?php

declare(strict_types=1);

namespace App\Modules\Tpv\Http\Resources;

use App\Modules\Nucleo\Support\DecimalApi;
use App\Modules\Tpv\Models\CajaSesion;
use App\Modules\Tpv\Support\EsperadoDeCaja;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin CajaSesion */
final class CorteCajaResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        $esperado = EsperadoDeCaja::visible($request);

        return [
            'id' => (string) $this->ulid,
            'folio' => $this->folio,
            'sucursal_id' => $this->sucursal_id,
            'usuario_id' => $this->usuario_id,
            'monto_apertura' => DecimalApi::dinero($this->monto_apertura),
            'monto_cierre' => $this->monto_cierre === null ? null : DecimalApi::dinero($this->monto_cierre),
            'total_teorico' => $this->when($esperado, fn () => $this->total_teorico === null ? null : DecimalApi::dinero($this->total_teorico)),
            'total_ventas_sistema' => $this->when($esperado, fn () => $this->total_ventas_sistema === null ? null : DecimalApi::dinero($this->total_ventas_sistema)),
            'diferencia' => $this->when($esperado, fn () => $this->diferencia === null ? null : DecimalApi::dinero($this->diferencia)),
            'fecha_apertura' => $this->fecha_apertura,
            'fecha_cierre' => $this->fecha_cierre,
            /** @var 'abierta'|'cerrada' */
            'estado' => $this->estado,
            'metodos' => $this->whenLoaded('cierreMetodos', fn () => CorteMetodoResource::collection($this->cierreMetodos)),
            /** @var string|null */
            'terminal' => $this->terminal?->nombre,
            /** @var string|null */
            'cajero' => $this->usuario?->getAttribute('nombre'),
            'fecha_operativa' => $this->fecha_operativa,
            'por_conciliar' => $this->estado === 'cerrada' && $this->cierreMetodos->contains(
                fn ($metodo) => $metodo->metodoPago?->getAttribute('tipo') !== 'efectivo' && $metodo->monto_conciliado === null,
            ),
            'revisado_en' => $this->revisado_en,
            'revisado_por' => $this->revisado_por,
            'nota_revision' => $this->nota_revision,
            'movimientos' => $this->when($esperado && $this->resource->relationLoaded('movimientos'), fn () => MovimientoLibroCorteResource::collection($this->movimientos)),
            'ventas' => $this->when($esperado && $this->resource->relationLoaded('ventas'), fn () => VentaResource::collection($this->ventas)),
            'gastos' => $this->whenLoaded('gastosDelCorte', fn () => GastoDelCorteResource::collection($this->resource->getRelation('gastosDelCorte'))),
            'retiros_depositos' => $this->when($esperado && $this->resource->relationLoaded('efectivoDelCorte'), fn () => MovimientoEfectivoResource::collection($this->resource->getRelation('efectivoDelCorte'))),
            'devoluciones_abonos' => $this->when($esperado && $this->resource->relationLoaded('movimientos'),
                fn () => MovimientoLibroCorteResource::collection($this->movimientos->whereIn('tipo', ['devolucion', 'abono_cxc', 'abono_apartado'])->values())),
        ];
    }
}
