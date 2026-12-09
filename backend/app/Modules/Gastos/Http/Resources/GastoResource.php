<?php

namespace App\Modules\Gastos\Http\Resources;

use App\Modules\Gastos\Models\Gasto;
use App\Modules\Nucleo\Support\DecimalApi;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Gasto
 */
class GastoResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            // DAT-08: el identificador público es el ulid.
            'id' => (string) $this->resource->getAttribute('ulid'),
            'descripcion' => $this->descripcion,
            'monto' => DecimalApi::dinero($this->monto),
            'fecha' => $this->fecha,
            'caja_sesion_id' => (string) $this->cajaSesion?->getAttribute('ulid'),
            'sucursal_id' => (int) $this->sucursal_id,
            'usuario_id' => (int) $this->usuario_id,
            'categoria_id' => (int) $this->categoria_id,
            'categoria_nombre' => $this->categoria?->nombre,
            /** @var 'activo'|'anulado' */
            'estado' => (string) $this->estado,
            'anulado_por' => $this->anulado_por,
            'anulado_en' => $this->anulado_en,
            'motivo_anulacion' => $this->motivo_anulacion,
        ];
    }
}
