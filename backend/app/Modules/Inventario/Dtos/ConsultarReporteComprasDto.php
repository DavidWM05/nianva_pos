<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Dtos;

final readonly class ConsultarReporteComprasDto
{
    public function __construct(public int $pagina, public int $filas, public ?int $sucursalId, public string $desde, public string $hasta, public ?int $proveedorId, public ?int $usuarioId) {}
}
