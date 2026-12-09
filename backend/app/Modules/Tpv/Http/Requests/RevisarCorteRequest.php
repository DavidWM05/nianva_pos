<?php

declare(strict_types=1);

namespace App\Modules\Tpv\Http\Requests;

use App\Modules\Nucleo\Http\Requests\SolicitudNegocio;
use App\Modules\Tpv\Dtos\RevisarCorteDto;

final class RevisarCorteRequest extends SolicitudNegocio
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        return ['nota' => ['required', 'string', 'max:500']];
    }

    public function toDto(): RevisarCorteDto
    {
        return new RevisarCorteDto((string) $this->validated('nota'));
    }
}
