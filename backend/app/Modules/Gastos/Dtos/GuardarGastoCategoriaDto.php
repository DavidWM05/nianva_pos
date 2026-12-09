<?php

declare(strict_types=1);

namespace App\Modules\Gastos\Dtos;

final readonly class GuardarGastoCategoriaDto
{
    public function __construct(public string $nombre, public bool $activo, public int $orden) {}

    /** @return array{nombre: string, activo: bool, orden: int} */
    public function atributos(): array
    {
        return ['nombre' => $this->nombre, 'activo' => $this->activo, 'orden' => $this->orden];
    }
}
