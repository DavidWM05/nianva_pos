<?php

declare(strict_types=1);

namespace App\Modules\GiftCards\Exceptions;

use App\Modules\Nucleo\Exceptions\ExcepcionNegocio;

final class GiftCardSaldoNoDisponibleException extends ExcepcionNegocio
{
    public function __construct()
    {
        parent::__construct('No se puede consultar el saldo de esta Gift Card.');
    }

    public function errorCode(): string
    {
        return 'gift_card_saldo_no_disponible';
    }

    public function status(): int
    {
        return 404;
    }
}
