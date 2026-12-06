<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Dtos;

use DateTimeImmutable;

final readonly class DatosLote
{
    public function __construct(
        public ?string $codigo = null,
        public ?string $fecha = null,
        public ?string $precision = null,
    ) {}

    public static function desde(?string $codigo, ?string $fecha): self
    {
        $codigo = trim($codigo ?? '');
        if ($fecha === null) {
            return new self($codigo === '' ? null : $codigo);
        }

        $mes = strlen($fecha) === 7;
        $dia = new DateTimeImmutable($mes ? $fecha.'-01' : $fecha);

        return new self($codigo === '' ? null : $codigo, $dia->format($mes ? 'Y-m-t' : 'Y-m-d'), $mes ? 'mes' : 'dia');
    }

    public function estaVacio(): bool
    {
        return $this->codigo === null && $this->fecha === null;
    }
}
