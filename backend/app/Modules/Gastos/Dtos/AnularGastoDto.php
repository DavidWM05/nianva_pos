<?php

declare(strict_types=1);

namespace App\Modules\Gastos\Dtos;

final readonly class AnularGastoDto
{
    public function __construct(public string $motivo) {}
}
