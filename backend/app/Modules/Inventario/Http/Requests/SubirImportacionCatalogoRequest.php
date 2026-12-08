<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Http\Requests;

use App\Modules\Inventario\Dtos\SubirImportacionCatalogoDto;
use App\Modules\Nucleo\Http\Requests\SolicitudNegocio;
use Illuminate\Http\UploadedFile;

final class SubirImportacionCatalogoRequest extends SolicitudNegocio
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'archivo' => ['required', 'file', 'extensions:csv,xlsx', 'mimes:csv,txt,xlsx', 'max:10240'],
            'modo' => ['sometimes', 'in:crear,actualizar'],
        ];
    }

    public function toDto(): SubirImportacionCatalogoDto
    {
        /** @var UploadedFile $archivo */
        $archivo = $this->validated('archivo');

        return new SubirImportacionCatalogoDto($archivo, $this->validated('modo') === 'actualizar');
    }
}
