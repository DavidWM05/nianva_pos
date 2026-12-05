<?php

declare(strict_types=1);

namespace App\Modules\Nucleo\Support;

use App\Modules\Nucleo\Exceptions\MetodoPagoInactivoException;
use App\Modules\Nucleo\Models\MetodoPago;

final class ReglasMetodoPago
{
    /** @param list<int> $ids */
    public static function exigirActivos(int $tenantId, array $ids): void
    {
        $inactivo = MetodoPago::sinTenant()
            ->where(fn ($consulta) => $consulta->whereNull('tenant_id')->orWhere('tenant_id', $tenantId))
            ->whereKey($ids)
            ->where('activo', false)
            ->exists();

        if ($inactivo) {
            throw new MetodoPagoInactivoException;
        }
    }
}
