<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Dtos;

use App\Modules\Inventario\Models\Producto;
use App\Modules\Inventario\Models\ProductoVariante;

/** D4: lo que el TPV o la compra necesitan para agregar la línea recién creada. */
final readonly class ProductoRapido
{
    public function __construct(
        public Producto $producto,
        public ProductoVariante $variante,
        public int|float|null $existencia,
    ) {}
}
