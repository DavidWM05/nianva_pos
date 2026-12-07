<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Http\Resources;

use App\Modules\Inventario\Models\ConteoInventario;
use App\Modules\Nucleo\Models\Usuario;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin ConteoInventario */
final class ConteoInventarioResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        $usuario = $request->user();
        $visible = ! $this->ciego || ($usuario instanceof Usuario && $usuario->tienePermiso('inventario.aplicar_conteo'));

        return [
            'id' => (string) $this->ulid,
            'folio' => (string) $this->folio,
            /** @var 'total'|'categoria'|'departamento'|'productos' */
            'alcance' => (string) $this->alcance,
            /** @var list<int> */
            'seleccion' => $this->seleccion,
            'ciego' => (bool) $this->ciego,
            /** @var 'borrador'|'aplicado'|'cancelado' */
            'estado' => (string) $this->estado,
            'sucursal_id' => (int) $this->sucursal_id,
            'creado_en' => $this->created_at?->toISOString(),
            'aplicado_en' => $this->aplicado_en?->toISOString(),
            'lineas' => ConteoInventarioLineaResource::collection($this->whenLoaded('lineas')),
            'resumen' => $this->when($visible, $this->resumen === null ? null : new ResumenConteoResource($this->resumen)),
        ];
    }
}
