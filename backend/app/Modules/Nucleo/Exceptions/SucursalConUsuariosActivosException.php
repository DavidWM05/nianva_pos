<?php

declare(strict_types=1);

namespace App\Modules\Nucleo\Exceptions;

final class SucursalConUsuariosActivosException extends ExcepcionNegocio
{
    public function __construct(private readonly int $sucursalId, private readonly int $usuarios)
    {
        parent::__construct('No se puede desactivar una sucursal con usuarios activos asignados.');
    }

    public function errorCode(): string
    {
        return 'sucursal_con_usuarios_activos';
    }

    public function status(): int
    {
        return 422;
    }

    /** @return array{sucursal_id: int, usuarios: int} */
    public function contexto(): array
    {
        return ['sucursal_id' => $this->sucursalId, 'usuarios' => $this->usuarios];
    }
}
