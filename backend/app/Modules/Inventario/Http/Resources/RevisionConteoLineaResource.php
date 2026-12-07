<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Http\Resources;

use App\Modules\Nucleo\Support\DecimalApi;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class RevisionConteoLineaResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => (string) $this->resource['id'],
            'cantidad_diferencia' => DecimalApi::cantidad($this->resource['cantidad_diferencia']),
            'valor' => DecimalApi::dinero($this->resource['valor']),
        ];
    }
}
