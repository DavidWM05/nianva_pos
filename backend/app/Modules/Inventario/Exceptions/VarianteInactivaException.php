<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Exceptions;

use App\Modules\Nucleo\Exceptions\ExcepcionNegocio;

final class VarianteInactivaException extends ExcepcionNegocio
{
    public function __construct()
    {
        parent::__construct('La variante está inactiva.');
    }

    public function errorCode(): string
    {
        return 'variante_inactiva';
    }
}
