<?php

declare(strict_types=1);

namespace App\Modules\Tpv\Http\Resources;

use App\Modules\Nucleo\Support\UlidPublico;
use App\Modules\Tpv\Models\VentaSuspendida;
use Carbon\CarbonInterface;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin VentaSuspendida */
final class VentaSuspendidaResource extends JsonResource
{
    /** @return array{id: string, terminal_id: int, cliente_id: string|null, cliente_nombre: string|null, lista_precio_id: int|null, etiqueta: string|null, creada_en: string, items: AnonymousResourceCollection} */
    public function toArray(Request $request): array
    {
        $lista = $this->getAttribute('lista_precio_id');
        $creada = $this->getAttribute('created_at');
        $clienteNombre = $this->cliente?->getAttribute('nombre');
        $etiqueta = $this->getAttribute('etiqueta');

        return [
            'id' => (string) $this->getAttribute('ulid'),
            'terminal_id' => (int) $this->getAttribute('terminal_id'),
            'cliente_id' => UlidPublico::de($this->resource, 'cliente'),
            /** @var string|null */
            'cliente_nombre' => is_string($clienteNombre) ? $clienteNombre : null,
            'lista_precio_id' => $lista === null ? null : (int) $lista,
            'etiqueta' => is_string($etiqueta) ? $etiqueta : null,
            /** @var string */
            'creada_en' => $creada instanceof CarbonInterface ? $creada->toAtomString() : '',
            'items' => VentaSuspendidaLineaResource::collection($this->lineas),
        ];
    }
}
