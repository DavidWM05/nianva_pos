<?php

declare(strict_types=1);

namespace App\Modules\Nucleo\Exceptions;

final class SucursalUltimaActivaException extends ExcepcionNegocio
{
    public function __construct(private readonly int $sucursalId)
    {
        parent::__construct('No se puede desactivar la última sucursal activa del tenant.');
    }

    public function errorCode(): string
    {
        return 'sucursal_ultima_activa';
    }

    public function status(): int
    {
        return 422;
    }

    /** @return array{sucursal_id: int} */
    public function contexto(): array
    {
        return ['sucursal_id' => $this->sucursalId];
    }
}
