<?php

declare(strict_types=1);

namespace App\Modules\Tpv\Http\Resources;

use App\Modules\Nucleo\Support\DecimalApi;
use App\Modules\Tpv\Models\VentaSuspendidaLinea;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin VentaSuspendidaLinea */
final class VentaSuspendidaLineaResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        $presentacion = $this->getAttribute('presentacion_id');
        $nombre = $this->variante?->producto?->getAttribute('nombre');

        return [
            'variante_id' => (int) $this->getAttribute('variante_id'),
            'presentacion_id' => $presentacion === null ? null : (int) $presentacion,
            'cantidad' => DecimalApi::cantidad((string) $this->getAttribute('cantidad')),
            /** @var string */
            'etiqueta' => is_string($nombre) ? $nombre : 'Variante '.$this->getAttribute('variante_id'),
        ];
    }
}
