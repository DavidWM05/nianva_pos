<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Dtos;

final readonly class FilaImportacionCatalogo
{
    /**
     * @param  array<string,mixed>  $producto
     * @param  array<string,mixed>  $variante
     * @param  list<int>  $atributos
     * @param  list<array{cantidad_minima: string, precio: string}>  $escalones
     */
    public function __construct(
        public array $producto,
        public array $variante,
        public ?int $productoId,
        public ?int $varianteId,
        public ?string $categoria,
        public ?string $departamento,
        public array $atributos,
        public array $escalones,
        public int|float|null $existencia,
        public int|float|null $stockMinimo,
        public ?DatosLote $lote,
        public string $accion,
    ) {}
}
