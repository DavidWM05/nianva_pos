<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Dtos;

final readonly class MotivoAjusteDto
{
    /** @param 'ajuste'|'merma' $tipo */
    public function __construct(
        public string $nombre,
        public string $tipo,
        // Solo en edición: true reactiva un motivo inactivo; null deja el estado como está.
        public ?bool $activo = null,
    ) {}

    /** @return array{nombre: string, tipo: 'ajuste'|'merma', activo?: bool} */
    public function datos(): array
    {
        $datos = ['nombre' => $this->nombre, 'tipo' => $this->tipo];
        if ($this->activo !== null) {
            $datos['activo'] = $this->activo;
        }

        return $datos;
    }
}
