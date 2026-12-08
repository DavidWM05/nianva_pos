<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Exceptions;

use App\Modules\Nucleo\Exceptions\ExcepcionNegocio;

/** D5: con movimientos en el kardex, cambiar la unidad cambiaría el significado de su existencia. */
final class UnidadVarianteConMovimientosException extends ExcepcionNegocio
{
    public function __construct(private readonly int $varianteId)
    {
        parent::__construct('La variante ya tiene movimientos de inventario; su unidad de medida no se puede cambiar.');
    }

    public function errorCode(): string
    {
        return 'unidad_variante_con_movimientos';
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
