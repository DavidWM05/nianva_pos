<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Exceptions;

use App\Modules\Nucleo\Exceptions\ExcepcionNegocio;

final class ProductoConExistenciaEnLotesException extends ExcepcionNegocio
{
    public function __construct()
    {
        parent::__construct('Deja la existencia en cero en todas las sucursales para desactivar los lotes.');
    }

    public function errorCode(): string
    {
        return 'producto_con_existencia_en_lotes';
    }

    public function status(): int
    {
        return 422;
    }
}
