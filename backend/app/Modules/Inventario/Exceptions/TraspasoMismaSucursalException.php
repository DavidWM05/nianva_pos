<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Exceptions;

use App\Modules\Nucleo\Exceptions\ExcepcionNegocio;

final class TraspasoMismaSucursalException extends ExcepcionNegocio
{
    public function __construct()
    {
        parent::__construct('Elige una sucursal destino distinta del origen.');
    }

    public function errorCode(): string
    {
        return 'traspaso_misma_sucursal';
    }

    public function status(): int
    {
        return 422;
    }

    /** @return array<string, mixed> */
    public function contexto(): array
    {
        return [];
    }
}
