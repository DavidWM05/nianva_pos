<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Http\Resources;

use App\Modules\Inventario\Models\Traspaso;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Traspaso */
final class TraspasoResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => (string) $this->ulid,
            'folio' => (string) $this->folio,
            /** @var 'en_transito'|'recibido'|'cancelado' */
            'estado' => (string) $this->estado,
            'sucursal_origen_id' => (int) $this->sucursal_origen_id,
            'sucursal_destino_id' => (int) $this->sucursal_destino_id,
            'enviado_en' => $this->enviado_en->toISOString(),
            'recibido_en' => $this->recibido_en?->toISOString(),
            'cancelado_en' => $this->cancelado_en?->toISOString(),
            'lineas' => TraspasoLineaResource::collection($this->whenLoaded('lineas')),
        ];
    }
}
