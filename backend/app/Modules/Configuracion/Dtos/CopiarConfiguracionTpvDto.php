<?php

declare(strict_types=1);

namespace App\Modules\Configuracion\Dtos;

final readonly class CopiarConfiguracionTpvDto
{
    public function __construct(public int $terminalOrigenId) {}
}
