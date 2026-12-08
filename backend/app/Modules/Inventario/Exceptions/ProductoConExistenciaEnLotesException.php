<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Exceptions;

use App\Modules\Nucleo\Exceptions\ExcepcionNegocio;

final class ProductoConExistenciaEnLotesException extends ExcepcionNegocio
{
    public function __construct(bool $enTransito = false)
    {
        parent::__construct($enTransito
            ? 'Recibe o cancela los traspasos en tránsito antes de desactivar los lotes.'
            : 'Deja la existencia en cero en todas las sucursales para desactivar los lotes.');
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
