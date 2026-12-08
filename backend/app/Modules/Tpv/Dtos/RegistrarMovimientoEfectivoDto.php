<?php

declare(strict_types=1);

namespace App\Modules\Tpv\Dtos;

final readonly class RegistrarMovimientoEfectivoDto
{
    /** @param 'retiro'|'deposito' $tipo */
    public function __construct(public string $tipo, public string $monto, public string $motivo) {}
}
