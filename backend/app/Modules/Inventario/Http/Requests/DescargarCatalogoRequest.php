<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Http\Requests;

use App\Modules\Inventario\Dtos\DescargaCatalogoDto;
use App\Modules\Nucleo\Http\Requests\SolicitudNegocio;

final class DescargarCatalogoRequest extends SolicitudNegocio
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        return ['formato' => ['sometimes', 'in:csv,xlsx']];
    }

    public function toDto(): DescargaCatalogoDto
    {
        return new DescargaCatalogoDto($this->validated('formato', 'csv'));
    }
}
