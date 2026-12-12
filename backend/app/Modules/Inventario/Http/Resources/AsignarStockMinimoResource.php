<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class AsignarStockMinimoResource extends JsonResource
{
    public static $wrap = null;

    /** @return array{actualizadas: int, omitidas: int} */
    public function toArray(Request $request): array
    {
        return ['actualizadas' => (int) $this->resource['actualizadas'], 'omitidas' => (int) $this->resource['omitidas']];
    }
}
