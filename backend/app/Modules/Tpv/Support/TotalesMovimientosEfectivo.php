<?php

declare(strict_types=1);

namespace App\Modules\Tpv\Support;

use App\Modules\Tpv\Models\CajaSesion;
use App\Modules\Tpv\Models\MovimientoEfectivo;

final class TotalesMovimientosEfectivo
{
    /** @return array{total_retiros: float, total_depositos: float} */
    public static function de(CajaSesion $caja): array
    {
        $activos = MovimientoEfectivo::query()->where('caja_sesion_id', $caja->id)->where('estado', 'activo');

        return [
            'total_retiros' => (float) (clone $activos)->where('tipo', 'retiro')->sum('monto'),
            'total_depositos' => (float) $activos->where('tipo', 'deposito')->sum('monto'),
        ];
    }
}
