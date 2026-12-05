<?php

declare(strict_types=1);

namespace App\Modules\UnidadesMedida\Exceptions;

use App\Modules\Nucleo\Exceptions\ExcepcionNegocio;

final class UnidadMedidaInactivaException extends ExcepcionNegocio
{
    public function __construct()
    {
        parent::__construct('La unidad de medida está inactiva.');
    }

    public function errorCode(): string
    {
        return 'unidad_medida_inactiva';
    }
}
