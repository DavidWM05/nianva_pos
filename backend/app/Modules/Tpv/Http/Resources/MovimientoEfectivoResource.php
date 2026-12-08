<?php

declare(strict_types=1);

namespace App\Modules\Tpv\Http\Resources;

use App\Modules\Nucleo\Support\DecimalApi;
use App\Modules\Tpv\Models\MovimientoEfectivo;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin MovimientoEfectivo */
final class MovimientoEfectivoResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->ulid,
            'folio' => $this->folio,
            'tipo' => $this->tipo,
            'monto' => DecimalApi::dinero($this->monto),
            'motivo' => $this->motivo,
            'estado' => $this->estado,
            'fecha' => $this->created_at?->toISOString(),
            'usuario_id' => $this->usuario_id,
            'supervisor_id' => $this->supervisor_id,
            'anulado_por' => $this->anulado_por,
            'anulado_en' => $this->anulado_en?->toISOString(),
            'motivo_anulacion' => $this->motivo_anulacion,
            'impreso' => $this->whenLoaded('usuario', fn () => new ImpresoMovimientoEfectivoResource($this->resource)),
        ];
    }
}
