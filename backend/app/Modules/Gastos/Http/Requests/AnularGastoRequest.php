<?php

declare(strict_types=1);

namespace App\Modules\Gastos\Http\Requests;

use App\Modules\Gastos\Dtos\AnularGastoDto;
use App\Modules\Nucleo\Http\Requests\SolicitudNegocio;

final class AnularGastoRequest extends SolicitudNegocio
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        return ['motivo' => ['required', 'string', 'max:500']];
    }

    public function toDto(): AnularGastoDto
    {
        return new AnularGastoDto((string) $this->validated('motivo'));
    }
}
