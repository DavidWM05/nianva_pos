<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Exceptions;

use App\Modules\Nucleo\Exceptions\ExcepcionNegocio;

final class ProveedorInactivoException extends ExcepcionNegocio
{
    public function __construct()
    {
        parent::__construct('El proveedor está inactivo.');
    }

    public function errorCode(): string
    {
        return 'proveedor_inactivo';
    }
}
