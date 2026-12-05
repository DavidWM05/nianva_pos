<?php

declare(strict_types=1);

namespace App\Modules\Nucleo\Exceptions;

final class SucursalInactivaException extends ExcepcionNegocio
{
    public function __construct()
    {
        parent::__construct('La sucursal está inactiva.');
    }

    public function errorCode(): string
    {
        return 'sucursal_inactiva';
    }
}
