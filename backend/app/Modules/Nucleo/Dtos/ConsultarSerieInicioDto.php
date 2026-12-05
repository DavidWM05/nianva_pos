<?php

declare(strict_types=1);

namespace App\Modules\Nucleo\Dtos;

final readonly class ConsultarSerieInicioDto
{
    /** @param '7d'|'30d'|'12m' $periodo */
    public function __construct(
        public ?int $sucursalId,
        public string $periodo,
    ) {}
}
