<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class RevisionConteoResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'productos_no_contados' => (int) $this->resource['productos_no_contados'],
            'lineas' => $this->when(
                isset($this->resource['lineas']),
                fn () => RevisionConteoLineaResource::collection($this->resource['lineas']),
            ),
            'resumen' => $this->when(
                isset($this->resource['resumen']),
                fn () => new ResumenConteoResource($this->resource['resumen']),
            ),
        ];
    }
}
