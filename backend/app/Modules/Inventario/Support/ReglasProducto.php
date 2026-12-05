<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Support;

use App\Modules\Inventario\Exceptions\ProductoInactivoException;
use App\Modules\Inventario\Models\Producto;

final class ReglasProducto
{
    public static function exigirActivo(Producto $producto): void
    {
        if (! $producto->getAttribute('activo')) {
            throw new ProductoInactivoException;
        }
    }

    public static function exigirActivoPorId(int $tenantId, int $id): void
    {
        self::exigirActivo(Producto::sinTenant()->where('tenant_id', $tenantId)->whereKey($id)->firstOrFail());
    }
}
