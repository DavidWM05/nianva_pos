<?php

declare(strict_types=1);

namespace App\Modules\Tpv\Exceptions;

use App\Modules\Nucleo\Exceptions\ExcepcionNegocio;

final class VentasSuspendidasTopeException extends ExcepcionNegocio
{
    public function __construct()
    {
        parent::__construct('Hay 20 ventas suspendidas en esta sucursal. Retoma o descarta una para continuar.');
    }

    public function errorCode(): string
    {
        return 'ventas_suspendidas_tope';
    }
}
