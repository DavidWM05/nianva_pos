<?php

declare(strict_types=1);

namespace App\Modules\Tpv\Exceptions;

use App\Modules\Nucleo\Exceptions\ExcepcionNegocio;

class EfectivoInsuficienteException extends ExcepcionNegocio
{
    public function __construct()
    {
        parent::__construct('El efectivo recibido es menor que el monto del pago.');
    }

    public function errorCode(): string
    {
        return 'efectivo_insuficiente';
    }
}
