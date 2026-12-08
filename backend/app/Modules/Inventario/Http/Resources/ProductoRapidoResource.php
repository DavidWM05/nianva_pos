<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Http\Resources;

use App\Modules\Inventario\Dtos\ProductoRapido;
use App\Modules\Nucleo\Support\Cantidad;
use App\Modules\Nucleo\Support\DecimalApi;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * D4: el producto recién dado de alta, con lo que el TPV o la compra necesitan para agregar la línea.
 *
 * @property ProductoRapido $resource
 */
final class ProductoRapidoResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        $producto = $this->resource->producto;
        $existencia = $this->resource->existencia;

        return [
            'id' => (int) $producto->id,
            'variante_id' => (int) $this->resource->variante->id,
            'nombre' => (string) $producto->getAttribute('nombre'),
            /** @var 'inventariable'|'servicio' */
            'tipo' => (string) $producto->getAttribute('tipo'),
            'codigo_barras' => $this->resource->variante->codigo_barras,
            'precio_venta' => DecimalApi::dinero((string) $producto->getAttribute('precio_venta')),
            'existencia' => $existencia === null ? null : DecimalApi::cantidad(Cantidad::cadena($existencia)),
        ];
    }
}
