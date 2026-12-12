<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Dtos;

final readonly class AsignarStockMinimoDto
{
    /** @param list<int>|null $varianteIds */
    public function __construct(public int $sucursalId, public string $stockMinimo, public ?array $varianteIds, public ?int $categoriaId, public ?string $texto) {}
}
