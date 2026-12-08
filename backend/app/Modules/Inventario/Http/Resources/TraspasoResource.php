<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Http\Resources;

use App\Modules\Inventario\Models\Traspaso;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Support\Cantidad;
use App\Modules\Nucleo\Support\DecimalApi;
use App\Modules\Nucleo\Support\Dinero;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Traspaso */
final class TraspasoResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => (string) $this->ulid,
            'folio' => (string) $this->folio,
            /** @var 'en_transito'|'recibido'|'cancelado' */
            'estado' => (string) $this->estado,
            'sucursal_origen_id' => (int) $this->sucursal_origen_id,
            'sucursal_destino_id' => (int) $this->sucursal_destino_id,
            'enviado_en' => $this->enviado_en->toISOString(),
            'recibido_en' => $this->recibido_en?->toISOString(),
            'cancelado_en' => $this->cancelado_en?->toISOString(),
            // C4: los nombres que pintan las pantallas y la remisión, sin otra consulta.
            'sucursal_origen_nombre' => (string) $this->sucursalOrigen?->nombre,
            'sucursal_destino_nombre' => (string) $this->sucursalDestino?->nombre,
            'enviado_por_nombre' => $this->nombreDe($this->enviadoPor),
            'recibido_por_nombre' => $this->nombreDe($this->recibidoPor),
            'cancelado_por_nombre' => $this->nombreDe($this->canceladoPor),
            /** @var string|null */
            'valor_faltante' => $this->whenLoaded('lineas', fn () => $this->valorFaltante()),
            'lineas' => TraspasoLineaResource::collection($this->whenLoaded('lineas')),
        ];
    }

    private function nombreDe(?Usuario $usuario): ?string
    {
        return $usuario === null ? null : trim($usuario->nombre.' '.$usuario->getAttribute('apellido'));
    }

    /** El faltante valorizado de todo el documento; null mientras no se recibe. */
    private function valorFaltante(): ?string
    {
        if ($this->estado !== 'recibido') {
            return null;
        }

        // La suma de los valores por línea, los mismos que publica TraspasoLineaResource.
        $total = Dinero::desde(0);
        foreach ($this->lineas as $linea) {
            $faltante = Cantidad::restar($linea->cantidad_enviada, (string) $linea->cantidad_recibida);
            $total = $total->sumar(Dinero::desdeProducto($linea->costo_unitario, Cantidad::cadena($faltante)));
        }

        return DecimalApi::dinero($total->aCadena());
    }
}
