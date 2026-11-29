<?php

declare(strict_types=1);

namespace App\Modules\Nucleo\Dtos;

final readonly class CambiarEstadoSucursalDto
{
    public function __construct(public bool $activo) {}
}
