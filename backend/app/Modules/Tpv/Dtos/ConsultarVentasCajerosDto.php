<?php

declare(strict_types=1);

namespace App\Modules\Tpv\Dtos;

final readonly class ConsultarVentasCajerosDto
{
    public function __construct(public int $pagina, public int $filas, public ?int $sucursalId, public string $desde, public string $hasta) {}
}
