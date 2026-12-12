<?php

declare(strict_types=1);

namespace App\Modules\Metricas\Dtos;

final readonly class ConsultarClientesFrecuentesDto
{
    public function __construct(public int $pagina, public int $filas, public ?int $sucursalId, public string $desde, public string $hasta, public int $minimoCompras) {}
}
