<?php

declare(strict_types=1);

namespace App\Modules\UnidadesMedida\Support;

use App\Modules\UnidadesMedida\Exceptions\UnidadMedidaInactivaException;
use App\Modules\UnidadesMedida\Models\UnidadMedida;

final class ReglasUnidadMedida
{
    /** @param list<int> $ids */
    public static function exigirActivas(int $tenantId, array $ids): void
    {
        if (UnidadMedida::sinTenant()
            ->where(fn ($consulta) => $consulta->whereNull('tenant_id')->orWhere('tenant_id', $tenantId))
            ->whereKey($ids)->where('activo', false)->exists()) {
            throw new UnidadMedidaInactivaException;
        }
    }
}
