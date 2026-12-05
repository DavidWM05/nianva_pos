<?php

declare(strict_types=1);

namespace App\Modules\Produccion\Support;

use App\Modules\Produccion\Exceptions\InsumoInactivoException;
use App\Modules\Produccion\Models\Insumo;

final class ReglasInsumo
{
    /** @param list<int> $ids */
    public static function exigirActivos(int $tenantId, array $ids): void
    {
        if (Insumo::sinTenant()->where('tenant_id', $tenantId)->whereKey($ids)->where('activo', false)->exists()) {
            throw new InsumoInactivoException;
        }
    }
}
