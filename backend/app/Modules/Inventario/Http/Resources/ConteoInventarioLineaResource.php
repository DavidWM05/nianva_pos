<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Http\Resources;

use App\Modules\Inventario\Models\ConteoInventarioLinea;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Support\Cantidad;
use App\Modules\Nucleo\Support\DecimalApi;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin ConteoInventarioLinea */
final class ConteoInventarioLineaResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        $usuario = $request->user();
        $visible = $usuario instanceof Usuario && $usuario->tienePermiso('inventario.aplicar_conteo');

        return [
            'id' => (string) $this->ulid,
            'variante_id' => (int) $this->variante_id,
            'lote_id' => $this->lote_id === null ? null : (int) $this->lote_id,
            'lote_codigo' => $this->lote_codigo,
            'fecha_caducidad' => $this->caducidad_capturada,
            'contado' => DecimalApi::cantidad($this->contado),
            'existencia_al_capturar' => $this->when($visible || ! $this->conteo->ciego, DecimalApi::cantidad($this->existencia_al_capturar)),
            'cantidad_diferencia' => $this->when($visible || ! $this->conteo->ciego, DecimalApi::cantidad(Cantidad::restar($this->contado, $this->existencia_al_capturar))),
        ];
    }
}
