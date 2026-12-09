<?php

declare(strict_types=1);

namespace App\Modules\Gastos\Exceptions;

use App\Modules\Nucleo\Exceptions\ExcepcionNegocio;

final class GastoNoAnulableException extends ExcepcionNegocio
{
    public function __construct(private readonly string $motivo)
    {
        parent::__construct('No se puede anular el gasto.');
    }

    public function errorCode(): string
    {
        return 'gasto_no_anulable';
    }

    /** @return array<string, mixed> */
    public function contexto(): array
    {
        return ['motivo' => $this->motivo];
    }
}
