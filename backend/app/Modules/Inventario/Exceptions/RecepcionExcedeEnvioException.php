<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Exceptions;

use App\Modules\Nucleo\Exceptions\ExcepcionNegocio;

final class RecepcionExcedeEnvioException extends ExcepcionNegocio
{
    public function __construct()
    {
        parent::__construct('La cantidad recibida no puede superar la enviada.');
    }

    public function errorCode(): string
    {
        return 'recepcion_excede_envio';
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
