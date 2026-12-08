<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Http\Resources;

use App\Modules\Inventario\Models\TraspasoLinea;
use App\Modules\Nucleo\Support\Cantidad;
use App\Modules\Nucleo\Support\DecimalApi;
use App\Modules\Nucleo\Support\Dinero;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin TraspasoLinea */
final class TraspasoLineaResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        $faltante = $this->cantidad_recibida === null ? null : Cantidad::restar($this->cantidad_enviada, $this->cantidad_recibida);

        return [
            'id' => (string) $this->ulid,
            'variante_id' => (int) $this->variante_id,
            'cantidad_enviada' => DecimalApi::cantidad($this->cantidad_enviada),
            'cantidad_recibida' => $this->cantidad_recibida === null ? null : DecimalApi::cantidad($this->cantidad_recibida),
            'cantidad_faltante' => $faltante === null ? null : DecimalApi::cantidad($faltante),
            'costo_unitario' => DecimalApi::dinero($this->costo_unitario),
            'valor_faltante' => $faltante === null ? null : DecimalApi::dinero(Dinero::desdeProducto($this->costo_unitario, Cantidad::cadena($faltante))->aCadena()),
            'lotes' => LoteEnviadoResource::collection($this->whenLoaded('lotesEnviados')),
        ];
    }
}
