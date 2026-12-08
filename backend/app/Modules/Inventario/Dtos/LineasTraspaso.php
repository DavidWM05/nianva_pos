<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Dtos;

final readonly class LineasTraspaso
{
    /** @param array<int, int|float> $cantidadesPorVariante */
    public function __construct(public array $cantidadesPorVariante) {}
}
