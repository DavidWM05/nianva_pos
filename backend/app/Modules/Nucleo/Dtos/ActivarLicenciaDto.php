<?php

declare(strict_types=1);

namespace App\Modules\Nucleo\Dtos;

final readonly class ActivarLicenciaDto
{
    public function __construct(
        #[\SensitiveParameter] public string $codigo,
    ) {}
}
