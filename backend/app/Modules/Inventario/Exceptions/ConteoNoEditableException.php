<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Exceptions;

use App\Modules\Nucleo\Exceptions\ExcepcionNegocio;

final class ConteoNoEditableException extends ExcepcionNegocio
{
    public function __construct(private readonly string $estado)
    {
        parent::__construct('El conteo ya está cerrado.');
    }

    public function errorCode(): string
    {
        return 'conteo_no_editable';
    }

    public function status(): int
    {
        return 422;
    }

    /** @return array<string, mixed> */
    public function contexto(): array
    {
        return ['estado' => $this->estado];
    }
}
