<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Exceptions;

use App\Modules\Nucleo\Exceptions\ExcepcionNegocio;

final class ImportacionConErroresException extends ExcepcionNegocio
{
    public function __construct()
    {
        parent::__construct('Corrige los errores del archivo antes de aplicar la importación.');
    }

    public function errorCode(): string
    {
        return 'importacion_con_errores';
    }

    public function status(): int
    {
        return 422;
    }
}
