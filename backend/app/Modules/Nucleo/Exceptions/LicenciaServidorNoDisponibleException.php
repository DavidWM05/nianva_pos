<?php

declare(strict_types=1);

namespace App\Modules\Nucleo\Exceptions;

final class LicenciaServidorNoDisponibleException extends ExcepcionNegocio
{
    public function errorCode(): string
    {
        return 'licencia_servidor_no_disponible';
    }

    public function status(): int
    {
        return 503;
    }

    /** @return array{reintentar: bool} */
    public function contexto(): array
    {
        return ['reintentar' => true];
    }
}
