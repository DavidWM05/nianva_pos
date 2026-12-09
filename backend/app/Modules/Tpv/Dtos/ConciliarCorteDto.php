<?php

declare(strict_types=1);

namespace App\Modules\Tpv\Dtos;

final readonly class ConciliarCorteDto
{
    public function __construct(public int $metodoPagoId, public string $monto, public ?string $nota) {}
}
