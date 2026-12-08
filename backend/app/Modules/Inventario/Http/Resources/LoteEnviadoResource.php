<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Http\Resources;

use App\Modules\Inventario\Models\Kardex;
use App\Modules\Nucleo\Support\DecimalApi;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Kardex */
final class LoteEnviadoResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'codigo' => $this->lote?->codigo,
            'fecha_caducidad' => $this->lote?->fecha_caducidad,
            'cantidad' => DecimalApi::cantidad($this->resource->getAttribute('cantidad')),
        ];
    }
}
