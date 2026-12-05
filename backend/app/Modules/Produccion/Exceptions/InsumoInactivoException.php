<?php

declare(strict_types=1);

namespace App\Modules\Produccion\Exceptions;

use App\Modules\Nucleo\Exceptions\ExcepcionNegocio;

final class InsumoInactivoException extends ExcepcionNegocio
{
    public function __construct()
    {
        parent::__construct('El insumo está inactivo.');
    }

    public function errorCode(): string
    {
        return 'insumo_inactivo';
    }
}
