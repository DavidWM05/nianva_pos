<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Exceptions;

use App\Modules\Nucleo\Exceptions\ExcepcionNegocio;

final class LineaFueraDeConteoException extends ExcepcionNegocio
{
    public function __construct(private readonly int $varianteId)
    {
        parent::__construct('La variante o el lote está fuera del alcance del conteo.');
    }

    public function errorCode(): string
    {
        return 'linea_fuera_de_conteo';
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
