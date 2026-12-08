<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Exceptions;

use App\Modules\Nucleo\Exceptions\ExcepcionNegocio;

final class ImportacionVencidaException extends ExcepcionNegocio
{
    public function __construct()
    {
        parent::__construct('La importación venció. Vuelve a subir el archivo.');
    }

    public function errorCode(): string
    {
        return 'importacion_vencida';
    }

    public function status(): int
    {
        return 422;
    }
}
