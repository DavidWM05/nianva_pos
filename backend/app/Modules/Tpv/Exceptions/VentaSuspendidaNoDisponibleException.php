<?php

declare(strict_types=1);

namespace App\Modules\Tpv\Exceptions;

use App\Modules\Nucleo\Exceptions\ExcepcionNegocio;

final class VentaSuspendidaNoDisponibleException extends ExcepcionNegocio
{
    public function __construct()
    {
        parent::__construct('La venta suspendida ya no está disponible en esta sucursal.');
    }

    public function errorCode(): string
    {
        return 'venta_suspendida_no_disponible';
    }
}
