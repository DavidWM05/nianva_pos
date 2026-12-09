<?php

declare(strict_types=1);

namespace App\Modules\Tpv\Dtos;

final readonly class RevisarCorteDto
{
    public function __construct(public string $nota) {}
}
