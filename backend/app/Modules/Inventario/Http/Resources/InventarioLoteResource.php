<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Http\Resources;

use App\Modules\Inventario\Models\InventarioLote;
use App\Modules\Nucleo\Support\DecimalApi;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin InventarioLote */
final class InventarioLoteResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            /** @var 'caducado'|'por_caducar'|'vigente' */
            'estado_caducidad' => (string) $this->getAttribute('estado_caducidad'),
            'id' => (string) $this->ulid,
            'codigo' => $this->codigo,
            'fecha_caducidad' => $this->fecha_caducidad,
            'caducidad_precision' => $this->caducidad_precision,
            'cantidad' => DecimalApi::cantidad($this->cantidad),
            'sucursal_id' => $this->sucursal_id,
            'variante_id' => $this->variante_id,
            /** @var int|null */
            'producto_id' => $this->variante?->getAttribute('producto_id'),
            /** @var string|null */
            'producto_nombre' => $this->variante?->producto?->getAttribute('nombre'),
        ];
    }
}
