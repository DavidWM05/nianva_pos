<?php

declare(strict_types=1);

namespace App\Modules\Nucleo\Exceptions;

final class SucursalConCajaAbiertaException extends ExcepcionNegocio
{
    public function __construct(private readonly int $sucursalId)
    {
        parent::__construct('No se puede desactivar una sucursal con una caja abierta.');
    }

    public function errorCode(): string
    {
        return 'sucursal_con_caja_abierta';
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
