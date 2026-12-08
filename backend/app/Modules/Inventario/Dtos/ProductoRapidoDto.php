<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Dtos;

/** D4: alta rápida de un producto con su variante única (D16) y, opcional, la existencia en tienda (D17). */
final readonly class ProductoRapidoDto
{
    public function __construct(
        public int $tenantId,
        public int $usuarioId,
        public int $sucursalId,
        public string $nombre,
        public string $tipo,
        public string $precioVenta,
        public string $costo,
        public ?int $categoriaId,
        public ?string $codigoBarras,
        public int|float|null $existencia,
        /** D5: la unidad de la variante; null es pieza. */
        public ?int $unidadMedidaId = null,
    ) {}
}
