<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Dtos;

final readonly class DescargaCatalogoDto
{
    public function __construct(public string $formato) {}
}
