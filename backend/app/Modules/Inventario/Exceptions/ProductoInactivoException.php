<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Exceptions;

use App\Modules\Nucleo\Exceptions\ExcepcionNegocio;

final class ProductoInactivoException extends ExcepcionNegocio
{
    public function __construct()
    {
        parent::__construct('El producto está inactivo.');
    }

    public function errorCode(): string
    {
        return 'producto_inactivo';
    }
}
