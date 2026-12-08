<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Exceptions;

use App\Modules\Nucleo\Exceptions\ExcepcionNegocio;

final class ImportacionExcedeLimiteException extends ExcepcionNegocio
{
    public function __construct(private readonly int $limite)
    {
        parent::__construct('El archivo pasa de '.$limite.' filas. Divide el catálogo en varios archivos.');
    }

    public function errorCode(): string
    {
        return 'importacion_excede_limite';
    }

    public function status(): int
    {
        return 422;
    }

    /** @return array<string, mixed> */
    public function contexto(): array
    {
        return ['limite' => $this->limite];
    }
}
