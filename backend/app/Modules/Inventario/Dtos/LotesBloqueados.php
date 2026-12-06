<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Dtos;

use App\Modules\Inventario\Models\InventarioLote;

final class LotesBloqueados
{
    /** @var array<int, array<int, int|float>> */
    public array $preferencias = [];

    /** @param array<int, list<InventarioLote>> $porVariante */
    public function __construct(
        public readonly int $tenantId,
        public readonly string $hoy,
        public array $porVariante,
    ) {}

    public function maneja(int $varianteId): bool
    {
        return array_key_exists($varianteId, $this->porVariante);
    }
}
