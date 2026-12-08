<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Exceptions;

use App\Modules\Nucleo\Exceptions\ExcepcionNegocio;

final class ProductoEsServicioException extends ExcepcionNegocio
{
    public function __construct(private readonly int $varianteId)
    {
        parent::__construct('Los servicios no manejan existencias.');
    }

    public function errorCode(): string
    {
        return 'producto_es_servicio';
    }

    public function status(): int
    {
        return 422;
    }

    /** @return array<string, mixed> */
    public function contexto(): array
    {
        return ['variante_id' => $this->varianteId];
    }
}
