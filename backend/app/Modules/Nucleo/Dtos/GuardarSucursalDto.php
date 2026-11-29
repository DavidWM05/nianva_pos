<?php

declare(strict_types=1);

namespace App\Modules\Nucleo\Dtos;

final readonly class GuardarSucursalDto
{
    /** @param list<string> $presentes */
    public function __construct(
        public ?string $nombre,
        public ?string $direccion,
        public ?string $telefono,
        public array $presentes,
    ) {}

    /** @return array<string, mixed> */
    public function datos(): array
    {
        $datos = [];
        foreach (['nombre', 'direccion', 'telefono'] as $campo) {
            if (in_array($campo, $this->presentes, true)) {
                $datos[$campo] = $this->{$campo};
            }
        }

        return $datos;
    }
}
