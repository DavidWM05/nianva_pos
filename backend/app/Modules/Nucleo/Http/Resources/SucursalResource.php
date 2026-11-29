<?php

declare(strict_types=1);

namespace App\Modules\Nucleo\Http\Resources;

use App\Modules\Nucleo\Models\Sucursal;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @property Sucursal $resource */
final class SucursalResource extends JsonResource
{
    /** @return array{id: int, nombre: string, direccion: string|null, telefono: string|null, activo: bool} */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->resource->id,
            'nombre' => $this->resource->nombre,
            'direccion' => $this->resource->direccion,
            'telefono' => $this->resource->telefono,
            'activo' => $this->resource->activo,
        ];
    }
}
