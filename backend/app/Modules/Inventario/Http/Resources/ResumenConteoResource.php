<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Http\Resources;

use App\Modules\Nucleo\Support\DecimalApi;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class ResumenConteoResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'cantidad_sobrante' => DecimalApi::cantidad($this->resource['cantidad_sobrante']),
            'cantidad_faltante' => DecimalApi::cantidad($this->resource['cantidad_faltante']),
            'cantidad_neta' => DecimalApi::cantidad($this->resource['cantidad_neta']),
            'valor_sobrante' => DecimalApi::dinero($this->resource['valor_sobrante']),
            'valor_faltante' => DecimalApi::dinero($this->resource['valor_faltante']),
            'valor_neto' => DecimalApi::dinero($this->resource['valor_neto']),
        ];
    }
}
