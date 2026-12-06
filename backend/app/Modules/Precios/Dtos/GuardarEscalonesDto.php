<?php

declare(strict_types=1);

namespace App\Modules\Precios\Dtos;

final readonly class GuardarEscalonesDto
{
    /** @param list<array{cantidad_minima: string, precio: string}> $escalones */
    public function __construct(public array $escalones) {}
}
