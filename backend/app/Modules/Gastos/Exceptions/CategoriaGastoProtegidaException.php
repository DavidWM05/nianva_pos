<?php

declare(strict_types=1);

namespace App\Modules\Gastos\Exceptions;

use App\Modules\Nucleo\Exceptions\ExcepcionNegocio;

final class CategoriaGastoProtegidaException extends ExcepcionNegocio
{
    public function __construct()
    {
        parent::__construct('La categoría es de sistema o está en uso. Las categorías en uso se pueden desactivar.');
    }

    public function errorCode(): string
    {
        return 'categoria_gasto_protegida';
    }
}
