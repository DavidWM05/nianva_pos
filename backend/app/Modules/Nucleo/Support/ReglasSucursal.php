<?php

declare(strict_types=1);

namespace App\Modules\Nucleo\Support;

use App\Modules\Nucleo\Exceptions\SucursalInactivaException;
use App\Modules\Nucleo\Models\Sucursal;

final class ReglasSucursal
{
    public static function exigirActiva(int $tenantId, ?int $id): void
    {
        if ($id !== null && Sucursal::sinTenant()->where('tenant_id', $tenantId)->whereKey($id)->where('activo', false)->exists()) {
            throw new SucursalInactivaException;
        }
    }
}
