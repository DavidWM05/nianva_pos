<?php

declare(strict_types=1);

namespace App\Modules\Tpv\Exceptions;

use App\Modules\Nucleo\Exceptions\ExcepcionNegocio;

final class NoHayEfectivoSuficienteException extends ExcepcionNegocio
{
    public function __construct(private readonly ?string $saldo = null)
    {
        parent::__construct('No hay efectivo suficiente para este movimiento.');
    }

    public function errorCode(): string
    {
        return 'no_hay_efectivo_suficiente';
    }

    /** @return array<string, mixed> */
    public function contexto(): array
    {
        return $this->saldo === null ? [] : ['saldo_efectivo' => $this->saldo];
    }
}
