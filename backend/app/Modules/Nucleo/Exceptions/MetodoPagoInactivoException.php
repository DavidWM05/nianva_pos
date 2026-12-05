<?php

declare(strict_types=1);

namespace App\Modules\Nucleo\Exceptions;

final class MetodoPagoInactivoException extends ExcepcionNegocio
{
    public function __construct()
    {
        parent::__construct('El método de pago está inactivo.');
    }

    public function errorCode(): string
    {
        return 'metodo_pago_inactivo';
    }
}
