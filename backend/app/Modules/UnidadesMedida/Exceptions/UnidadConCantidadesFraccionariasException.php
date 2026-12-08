<?php

declare(strict_types=1);

namespace App\Modules\UnidadesMedida\Exceptions;

use App\Modules\Nucleo\Exceptions\ExcepcionNegocio;

/** D5: una unidad no pasa a entera mientras haya apartados activos o ventas suspendidas con decimales en ella. */
final class UnidadConCantidadesFraccionariasException extends ExcepcionNegocio
{
    public function __construct(
        private readonly int $unidadMedidaId,
        private readonly int $apartados,
        private readonly int $suspendidas,
    ) {
        parent::__construct('La unidad tiene apartados activos o ventas suspendidas con cantidades con decimales. Liquídalos o cámbialos antes de hacerla entera.');
    }

    public function errorCode(): string
    {
        return 'unidad_con_cantidades_fraccionarias';
    }

    public function status(): int
    {
        return 422;
    }

    /** @return array<string, mixed> */
    public function contexto(): array
    {
        return ['unidad_medida_id' => $this->unidadMedidaId, 'apartados' => $this->apartados, 'ventas_suspendidas' => $this->suspendidas];
    }
}
