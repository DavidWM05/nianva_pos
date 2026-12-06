<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Http\Resources;

use App\Modules\Inventario\Models\Kardex;
use App\Modules\Nucleo\Support\DecimalApi;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Kardex */
final class MovimientoInventarioResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'cantidad' => DecimalApi::cantidad($this->getAttribute('cantidad')),
            'stock_antes' => DecimalApi::cantidad($this->stock_antes),
            'stock_despues' => DecimalApi::cantidad($this->stock_despues),
        ];
    }
}
