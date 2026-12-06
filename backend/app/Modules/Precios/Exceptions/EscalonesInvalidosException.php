<?php

declare(strict_types=1);

namespace App\Modules\Precios\Exceptions;

use App\Modules\Nucleo\Exceptions\ExcepcionNegocio;

final class EscalonesInvalidosException extends ExcepcionNegocio
{
    public function __construct(private readonly int $indice)
    {
        parent::__construct('Revisa la cantidad y el precio del escalón. Las cantidades deben subir y los precios bajar.');
    }

    public function errorCode(): string
    {
        return 'escalones_invalidos';
    }

    /** @return array{indice: int} */
    public function contexto(): array
    {
        return ['indice' => $this->indice];
    }

    public function status(): int
    {
        return 422;
    }
}
