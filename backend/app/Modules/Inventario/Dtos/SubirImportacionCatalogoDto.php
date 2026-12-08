<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Dtos;

use Illuminate\Http\UploadedFile;

final readonly class SubirImportacionCatalogoDto
{
    public function __construct(public UploadedFile $archivo, public bool $actualizar) {}
}
