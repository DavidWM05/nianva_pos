<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Dtos;

final readonly class ConsultarReordenDto
{
    public function __construct(public int $pagina, public int $filas, public ?int $sucursalId, public ?int $categoriaId, public ?int $proveedorId, public ?string $texto) {}
}
