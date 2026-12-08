<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Exceptions;

use App\Modules\Nucleo\Exceptions\ExcepcionNegocio;

final class RecepcionLineasInvalidasException extends ExcepcionNegocio
{
    public function __construct()
    {
        parent::__construct('Indica lo recibido en cada línea enviada, incluso si la cantidad es cero.');
    }

    public function errorCode(): string
    {
        return 'recepcion_lineas_invalidas';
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
