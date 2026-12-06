<?php

declare(strict_types=1);

namespace App\Modules\Tpv\Exceptions;

use App\Modules\Nucleo\Exceptions\ExcepcionNegocio;

final class CreditoRequiereClienteException extends ExcepcionNegocio
{
    public function __construct()
    {
        parent::__construct('Selecciona un cliente para registrar una venta a crédito.');
    }

    public function errorCode(): string
    {
        return 'credito_requiere_cliente';
    }
}
