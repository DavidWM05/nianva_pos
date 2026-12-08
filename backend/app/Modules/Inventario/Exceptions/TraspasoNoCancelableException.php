<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Exceptions;

use App\Modules\Nucleo\Exceptions\ExcepcionNegocio;

final class TraspasoNoCancelableException extends ExcepcionNegocio
{
    public function __construct()
    {
        parent::__construct('Solo se puede cancelar un traspaso en tránsito.');
    }

    public function errorCode(): string
    {
        return 'traspaso_no_cancelable';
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
