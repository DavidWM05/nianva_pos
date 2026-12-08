<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Http\Resources;

use App\Modules\Inventario\Models\Producto;
use App\Modules\Inventario\Services\ImagenProducto;
use App\Modules\Nucleo\Support\DecimalApi;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Producto
 */
class ProductoResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'nombre' => $this->nombre,
            'tipo' => $this->tipo,
            'descripcion' => $this->descripcion,
            'categoria' => $this->whenLoaded(
                'categoria',
                fn () => $this->categoria ? ['id' => $this->categoria->id, 'nombre' => $this->categoria->nombre] : null,
            ),
            'departamento' => $this->whenLoaded(
                'departamento',
                fn () => $this->departamento ? ['id' => $this->departamento->id, 'nombre' => $this->departamento->nombre] : null,
            ),
            'precio_compra' => DecimalApi::dinero($this->precio_compra),
            'precio_venta' => DecimalApi::dinero($this->precio_venta),
            'tasa_iva' => $this->tasa_iva === null ? null : DecimalApi::tasa($this->tasa_iva),
            'exento_iva' => $this->exento_iva,
            'imagen_url' => ImagenProducto::enlace($this->resource),
            'no_resurtible' => $this->no_resurtible,
            'sin_descuento' => $this->sin_descuento,
            'activo' => $this->activo,
            'maneja_lotes' => $this->maneja_lotes,
            'dias_aviso_caducidad' => $this->dias_aviso_caducidad,
            // Solo presente en index() (via selectSub) -- show() no lo
            // necesita, ahi se ven las variantes con su stock por sucursal
            // directamente. Se consulta getAttributes() (no el atributo)
            // para no disparar MissingAttributeException cuando la consulta
            // no selecciono stock_total.
            'stock_total' => $this->when(
                $this->tipo !== 'servicio' && array_key_exists('stock_total', $this->resource->getAttributes()),
                fn () => DecimalApi::cantidad($this->stock_total),
            ),
            'variantes' => ProductoVarianteResource::collection($this->whenLoaded('variantes')),
        ];
    }
}
