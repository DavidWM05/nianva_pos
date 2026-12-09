<?php

declare(strict_types=1);

namespace App\Modules\Gastos\Http\Resources;

use App\Modules\Gastos\Models\GastoCategoria;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin GastoCategoria */
final class GastoCategoriaResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => (int) $this->id,
            'nombre' => (string) $this->nombre,
            'activo' => (bool) $this->activo,
            'es_sistema' => (bool) $this->es_sistema,
            'orden' => (int) $this->orden,
        ];
    }
}
