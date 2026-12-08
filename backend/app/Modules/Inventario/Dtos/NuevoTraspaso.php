<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Dtos;

final readonly class NuevoTraspaso
{
    public function __construct(
        public int $tenantId,
        public int $usuarioId,
        public int $origen,
        public int $destino,
        public LineasTraspaso $lineas,
    ) {}
}
