<?php

declare(strict_types=1);

namespace App\Modules\Tpv\Http\Requests;

use App\Modules\Nucleo\Http\Requests\SolicitudNegocio;
use App\Modules\Tpv\Dtos\RegistrarMovimientoEfectivoDto;

final class RegistrarMovimientoEfectivoRequest extends SolicitudNegocio
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'tipo' => ['required', 'in:retiro,deposito'],
            'monto' => ['required', 'numeric', 'decimal:0,2', 'min:0.01', 'max:9999999999.99'],
            'motivo' => ['required', 'string', 'max:500'],
        ];
    }

    public function toDto(): RegistrarMovimientoEfectivoDto
    {
        return new RegistrarMovimientoEfectivoDto($this->validated('tipo'), (string) $this->validated('monto'), $this->validated('motivo'));
    }
}
