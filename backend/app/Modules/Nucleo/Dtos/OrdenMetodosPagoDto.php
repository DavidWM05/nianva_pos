<?php

declare(strict_types=1);

namespace App\Modules\Nucleo\Dtos;

final readonly class OrdenMetodosPagoDto
{
    /** @param list<int> $metodos ids en el orden del cobro */
    public function __construct(public array $metodos) {}
}
