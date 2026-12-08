<?php

declare(strict_types=1);

namespace App\Aplicacion\Caja;

use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Tpv\Models\MovimientoEfectivo;

final class ConsultarMovimientoEfectivo
{
    public function ejecutar(MovimientoEfectivo $movimiento, Usuario $usuario): MovimientoEfectivo
    {
        $sucursal = (int) $usuario->getAttribute('sucursal_id');
        $caja = $movimiento->cajaSesion()->where('sucursal_id', $sucursal)->firstOrFail();
        $caja->load('sucursal');
        $movimiento->setRelation('cajaSesion', $caja);
        $movimiento->load('usuario');

        return $movimiento;
    }
}
