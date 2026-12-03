<?php

declare(strict_types=1);

namespace App\Modules\Crm\Exceptions;

use App\Modules\Nucleo\Exceptions\ExcepcionNegocio;

class ClienteInactivoException extends ExcepcionNegocio
{
    public function __construct()
    {
        parent::__construct('El cliente esta inactivo.');
    }

    public function errorCode(): string
    {
        return 'cliente_inactivo';
    }
}
