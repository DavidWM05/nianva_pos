<?php

declare(strict_types=1);

namespace App\Modules\Nucleo\Http\Requests;

use App\Modules\Nucleo\Dtos\CambiarEstadoSucursalDto;

final class CambiarEstadoSucursalRequest extends SolicitudNegocio
{
    /** @return array<string, list<string>> */
    public function rules(): array
    {
        return ['activo' => ['required', 'boolean']];
    }

    public function toDto(): CambiarEstadoSucursalDto
    {
        return new CambiarEstadoSucursalDto($this->boolean('activo'));
    }
}
