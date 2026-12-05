<?php

declare(strict_types=1);

namespace App\Modules\Precios\Support;

use App\Modules\Precios\Exceptions\ListaPrecioNoDisponibleException;
use App\Modules\Precios\Models\ListaPrecio;

final class ReglasListaPrecio
{
    public static function exigirActiva(int $tenantId, ?int $id): void
    {
        if ($id !== null && ! ListaPrecio::sinTenant()->where('tenant_id', $tenantId)->whereKey($id)->where('activo', true)->exists()) {
            throw new ListaPrecioNoDisponibleException($id);
        }
    }
}
