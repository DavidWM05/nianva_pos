<?php

declare(strict_types=1);

namespace App\Modules\Tpv\Http\Requests;

use App\Modules\Nucleo\Http\Requests\SolicitudNegocio;
use App\Modules\Tpv\Dtos\ConsultarCajaDeMovimientoDto;

final class ListarMovimientosEfectivoRequest extends SolicitudNegocio
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        return ['caja_sesion_id' => ['required', 'ulid']];
    }

    public function toDto(): ConsultarCajaDeMovimientoDto
    {
        return new ConsultarCajaDeMovimientoDto($this->validated('caja_sesion_id'));
    }
}
