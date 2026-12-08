<?php

declare(strict_types=1);

namespace App\Modules\Tpv\Http\Requests;

use App\Modules\Nucleo\Http\Requests\SolicitudNegocio;
use App\Modules\Tpv\Dtos\AnularMovimientoEfectivoDto;

final class AnularMovimientoEfectivoRequest extends SolicitudNegocio
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        return ['motivo' => ['required', 'string', 'max:500']];
    }

    public function toDto(): AnularMovimientoEfectivoDto
    {
        return new AnularMovimientoEfectivoDto($this->validated('motivo'));
    }
}
