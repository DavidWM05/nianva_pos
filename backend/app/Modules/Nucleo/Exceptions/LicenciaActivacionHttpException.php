<?php

declare(strict_types=1);

namespace App\Modules\Nucleo\Exceptions;

final class LicenciaActivacionHttpException extends ExcepcionNegocio
{
    public function __construct(private readonly string $motivo)
    {
        parent::__construct('No se pudo activar la licencia. Revisa el código e inténtalo de nuevo.');
    }

    public function errorCode(): string
    {
        return 'licencia_activacion_fallida';
    }

    public function status(): int
    {
        return 422;
    }

    /** @return array{motivo: string} */
    public function contexto(): array
    {
        return ['motivo' => $this->motivo];
    }
}
