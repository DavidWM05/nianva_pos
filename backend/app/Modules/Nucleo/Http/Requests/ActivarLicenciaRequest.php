<?php

declare(strict_types=1);

namespace App\Modules\Nucleo\Http\Requests;

use App\Modules\Nucleo\Dtos\ActivarLicenciaDto;

final class ActivarLicenciaRequest extends SolicitudNegocio
{
    /** @return array<string, list<string>> */
    public function rules(): array
    {
        return [
            'codigo' => ['required', 'string', 'min:8', 'max:40'],
        ];
    }

    public function toDto(): ActivarLicenciaDto
    {
        return new ActivarLicenciaDto(trim((string) $this->validated('codigo')));
    }
}
