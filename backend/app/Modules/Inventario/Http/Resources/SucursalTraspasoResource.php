<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Http\Resources;

use App\Modules\Nucleo\Models\Sucursal;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * C4: una sucursal que se puede elegir como destino de un traspaso o en los filtros del listado.
 *
 * @mixin Sucursal
 */
final class SucursalTraspasoResource extends JsonResource
{
    /** @return array{id: int, nombre: string} */
    public function toArray(Request $request): array
    {
        return [
            'id' => (int) $this->id,
            'nombre' => (string) $this->nombre,
        ];
    }
}
