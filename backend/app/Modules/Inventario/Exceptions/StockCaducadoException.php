<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Exceptions;

use App\Modules\Nucleo\Exceptions\ExcepcionNegocio;
use App\Modules\Nucleo\Support\DecimalApi;

final class StockCaducadoException extends ExcepcionNegocio
{
    public function __construct(
        private readonly int $varianteId,
        private readonly int|float $vigente,
        private readonly int|float $caducado,
    ) {
        parent::__construct('La existencia vigente no alcanza. El lote caducado solo puede salir por merma.');
    }

    public function errorCode(): string
    {
        return 'stock_caducado';
    }

    public function status(): int
    {
        return 422;
    }

    /** @return array{variante_id: int, disponible_vigente: string, disponible_caducado: string} */
    public function contexto(): array
    {
        return [
            'variante_id' => $this->varianteId,
            'disponible_vigente' => DecimalApi::cantidad($this->vigente),
            'disponible_caducado' => DecimalApi::cantidad($this->caducado),
        ];
    }
}
