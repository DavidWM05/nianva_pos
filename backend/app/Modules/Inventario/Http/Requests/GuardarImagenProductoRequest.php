<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Http\Requests;

use App\Modules\Nucleo\Http\Requests\SolicitudNegocio;
use Illuminate\Http\UploadedFile;

class GuardarImagenProductoRequest extends SolicitudNegocio
{
    /** @return array<string, list<string>> */
    public function rules(): array
    {
        return [
            'imagen' => [
                'required',
                'image',
                'mimes:'.implode(',', config()->array('imagenes-productos.tipos')),
                'max:'.config()->integer('imagenes-productos.max_kib'),
            ],
        ];
    }

    public function toDto(): UploadedFile
    {
        /** @var UploadedFile $imagen */
        $imagen = $this->validated('imagen');

        return $imagen;
    }
}
