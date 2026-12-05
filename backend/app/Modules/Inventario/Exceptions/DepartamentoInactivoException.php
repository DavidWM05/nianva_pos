<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Exceptions;

use App\Modules\Nucleo\Exceptions\ExcepcionNegocio;

final class DepartamentoInactivoException extends ExcepcionNegocio
{
    public function __construct()
    {
        parent::__construct('El departamento está inactivo.');
    }

    public function errorCode(): string
    {
        return 'departamento_inactivo';
    }
}
