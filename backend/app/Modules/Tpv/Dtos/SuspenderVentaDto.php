<?php

declare(strict_types=1);

namespace App\Modules\Tpv\Dtos;

final readonly class SuspenderVentaDto
{
    /** @param list<array{variante_id: int, presentacion_id?: int|null, cantidad: float|int|string}> $items */
    public function __construct(
        public int $clienteId,
        public ?int $listaPrecioId,
        public ?string $etiqueta,
        public array $items,
    ) {}
}
