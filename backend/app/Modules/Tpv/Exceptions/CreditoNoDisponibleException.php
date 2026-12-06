<?php

declare(strict_types=1);

namespace App\Modules\Tpv\Exceptions;

use App\Modules\Nucleo\Exceptions\ExcepcionNegocio;

final class CreditoNoDisponibleException extends ExcepcionNegocio
{
    public function __construct()
    {
        parent::__construct('Este cliente no tiene crédito configurado.');
    }

    public function errorCode(): string
    {
        return 'credito_no_disponible';
    }
}
