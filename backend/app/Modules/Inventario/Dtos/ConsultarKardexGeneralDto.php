<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Dtos;

final readonly class ConsultarKardexGeneralDto
{
    public function __construct(public int $pagina, public int $filas, public ?int $sucursalId, public string $desde, public string $hasta, public ?string $tipo, public ?int $varianteId, public ?int $usuarioId, public ?string $texto) {}
}
