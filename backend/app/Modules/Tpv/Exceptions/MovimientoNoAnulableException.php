<?php

declare(strict_types=1);

namespace App\Modules\Tpv\Exceptions;

use App\Modules\Nucleo\Exceptions\ExcepcionNegocio;

final class MovimientoNoAnulableException extends ExcepcionNegocio
{
    /** @param 'caja_cerrada'|'ya_anulado' $motivo */
    public function __construct(private readonly string $motivo)
    {
        parent::__construct($motivo === 'caja_cerrada' ? 'El movimiento pertenece a una caja cerrada.' : 'El movimiento ya está anulado.');
    }

    public function errorCode(): string
    {
        return 'movimiento_no_anulable';
    }

    /** @return array<string, mixed> */
    public function contexto(): array
    {
        return ['motivo' => $this->motivo];
    }
}
