<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Exceptions;

use App\Modules\Nucleo\Exceptions\ExcepcionNegocio;

final class CategoriaInactivaException extends ExcepcionNegocio
{
    public function __construct()
    {
        parent::__construct('La categoría está inactiva.');
    }

    public function errorCode(): string
    {
        return 'categoria_inactiva';
    }
}
