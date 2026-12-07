<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Dtos;

final readonly class LineaCapturada
{
    public function __construct(
        public int $varianteId,
        public int|float $contado,
        public ?string $loteUlid = null,
        public ?string $codigo = null,
        public ?string $caducidad = null,
    ) {}
}
