<?php

declare(strict_types=1);

namespace App\Modules\Tpv\Http\Resources;

use App\Modules\Nucleo\Http\Resources\DatosImpreso;
use App\Modules\Nucleo\Support\DecimalApi;
use App\Modules\Tpv\Models\MovimientoEfectivo;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin MovimientoEfectivo */
final class ImpresoMovimientoEfectivoResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        $datos = DatosImpreso::de($this->cajaSesion?->sucursal, $this->usuario, $this->folio, $this->created_at);

        return [
            'id' => $this->ulid,
            /** @var array{empresa:string,rfc:?string,telefono:?string,logo_url:?string,sucursal:string,folio:?string,fecha:?string,usuario:?string} */
            'encabezado' => $datos['encabezado'],
            'tipo' => $this->tipo,
            'monto' => DecimalApi::dinero($this->monto),
            'motivo' => $this->motivo,
            'estado' => $this->estado,
        ];
    }
}
