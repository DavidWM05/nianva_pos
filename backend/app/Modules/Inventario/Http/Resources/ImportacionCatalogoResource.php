<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Http\Resources;

use App\Modules\Inventario\Models\ImportacionCatalogo;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin ImportacionCatalogo */
final class ImportacionCatalogoResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->ulid,
            'estado' => $this->estado,
            'vence_en' => $this->vence_en->toISOString(),
            'resumen' => $this->resumen,
            'errores' => $this->errores,
        ];
    }
}
