<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Dtos;

final readonly class CapturaConteo
{
    /** @param list<LineaCapturada> $lineas */
    public function __construct(public bool $sumar, public array $lineas) {}
}
