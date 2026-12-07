<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Dtos;

final readonly class NuevoConteo
{
    /** @param list<int> $seleccion */
    public function __construct(
        public int $tenantId,
        public int $sucursalId,
        public int $usuarioId,
        public string $alcance,
        public array $seleccion,
        public bool $ciego,
    ) {}
}
