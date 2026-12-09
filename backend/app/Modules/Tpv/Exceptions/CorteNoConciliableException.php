<?php

declare(strict_types=1);

namespace App\Modules\Tpv\Exceptions;

use App\Modules\Nucleo\Exceptions\ExcepcionNegocio;

final class CorteNoConciliableException extends ExcepcionNegocio
{
    public function __construct(private readonly string $motivo)
    {
        parent::__construct('No se puede conciliar o revisar este corte.');
    }

    public function errorCode(): string
    {
        return 'corte_no_conciliable';
    }

    /** @return array<string, mixed> */
    public function contexto(): array
    {
        return ['motivo' => $this->motivo];
    }
}
