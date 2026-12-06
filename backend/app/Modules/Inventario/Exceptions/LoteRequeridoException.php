<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Exceptions;

use App\Modules\Nucleo\Exceptions\ExcepcionNegocio;

final class LoteRequeridoException extends ExcepcionNegocio
{
    public function __construct()
    {
        parent::__construct('Indica el lote o la fecha de caducidad.');
    }

    public function errorCode(): string
    {
        return 'lote_requerido';
    }

    public function status(): int
    {
        return 422;
    }
}
