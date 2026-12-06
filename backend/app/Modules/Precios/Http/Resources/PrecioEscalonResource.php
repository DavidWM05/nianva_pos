<?php

declare(strict_types=1);

namespace App\Modules\Precios\Http\Resources;

use App\Modules\Nucleo\Support\DecimalApi;
use App\Modules\Precios\Models\PrecioEscalon;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin PrecioEscalon */
final class PrecioEscalonResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'cantidad_minima' => DecimalApi::cantidad((string) $this->getAttribute('cantidad_minima')),
            'precio' => DecimalApi::dinero((string) $this->getAttribute('precio')),
        ];
    }
}
