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
    public function toArray(Request $request): array
    {
        return [
            'id' => (string) $this->ulid,
            'codigo' => $this->codigo,
            'fecha_caducidad' => $this->fecha_caducidad,
            'caducidad_precision' => $this->caducidad_precision,
            'cantidad' => DecimalApi::cantidad($this->cantidad),
            'sucursal_id' => $this->sucursal_id,
            'variante_id' => $this->variante_id,
            'producto_id' => $this->variante?->producto_id,
            'producto_nombre' => $this->variante?->producto?->nombre,
        ];
    }
}
