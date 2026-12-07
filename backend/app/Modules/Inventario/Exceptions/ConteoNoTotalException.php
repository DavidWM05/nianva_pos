<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Exceptions;

use App\Modules\Nucleo\Exceptions\ExcepcionNegocio;

final class ConteoNoTotalException extends ExcepcionNegocio
{
    public function __construct()
    {
        parent::__construct('Solo un conteo total permite marcar en cero las existencias no contadas.');
    }

    public function errorCode(): string
    {
        return 'conteo_no_total';
    }

    public function status(): int
    {
        return 422;
    }

    /** @return array<string, mixed> */
    public function contexto(): array
    {
        return [];
    }
}
