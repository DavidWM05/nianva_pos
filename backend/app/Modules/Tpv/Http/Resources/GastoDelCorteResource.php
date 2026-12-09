<?php

declare(strict_types=1);

namespace App\Modules\Tpv\Http\Resources;

use App\Modules\Gastos\Models\Gasto;
use App\Modules\Nucleo\Support\DecimalApi;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Gasto */
final class GastoDelCorteResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => (string) $this->ulid,
            'descripcion' => (string) $this->descripcion,
            'categoria_nombre' => (string) $this->categoria?->nombre,
            'monto' => DecimalApi::dinero($this->monto),
            'estado' => (string) $this->estado,
        ];
    }
}
