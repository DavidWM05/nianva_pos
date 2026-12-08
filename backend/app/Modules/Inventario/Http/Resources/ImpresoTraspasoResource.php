<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Http\Resources;

use App\Modules\Inventario\Models\Traspaso;
use App\Modules\Nucleo\Http\Resources\DatosImpreso;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * C4 (UI-12): la foto de la remisión de un traspaso. El encabezado común de los impresos con la
 * sucursal de origen, quien envía y la fecha de envío, y el traspaso detallado tal como lo publica
 * su registro. La pantalla solo lo traduce al impreso de `ui/print`.
 */
final class ImpresoTraspasoResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        $traspaso = $this->resource;
        if (! $traspaso instanceof Traspaso) {
            throw new \LogicException('Se requiere un traspaso.');
        }
        $datos = DatosImpreso::de($traspaso->sucursalOrigen, $traspaso->enviadoPor, $traspaso->folio, $traspaso->enviado_en);

        return [
            /** @var array{empresa:string,rfc:?string,telefono:?string,logo_url:?string,sucursal:string,folio:?string,fecha:?string,usuario:?string} */
            'encabezado' => $datos['encabezado'],
            'traspaso' => new TraspasoResource($traspaso),
            /** @var array{mensaje_ticket:?string} */
            'pie' => $datos['pie'],
        ];
    }
}
