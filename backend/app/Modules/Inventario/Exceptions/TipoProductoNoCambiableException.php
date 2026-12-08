<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Exceptions;

use App\Modules\Nucleo\Exceptions\ExcepcionNegocio;

final class TipoProductoNoCambiableException extends ExcepcionNegocio
{
    /** @param 'tipo_modificado'|'apartados_activos'|'existencia'|'lotes'|'traspasos_en_transito' $motivo */
    public function __construct(private readonly string $motivo, private readonly ?int $apartados = null)
    {
        parent::__construct(match ($motivo) {
            'tipo_modificado' => 'El tipo de producto cambió durante la operación. Vuelve a intentarlo.',
            'apartados_activos' => 'Liquida o cancela los apartados activos antes de cambiar el tipo de producto.',
            'existencia' => 'Deja la existencia en cero en todas las sucursales antes de cambiar a servicio.',
            'lotes' => 'Un producto con lotes no puede cambiar a servicio.',
            'traspasos_en_transito' => 'Recibe o cancela los traspasos en tránsito antes de cambiar a servicio.',
        });
    }

    public function errorCode(): string
    {
        return 'tipo_producto_no_cambiable';
    }

    public function status(): int
    {
        return 422;
    }

    /** @return array<string, mixed> */
    public function contexto(): array
    {
        return $this->apartados === null
            ? ['motivo' => $this->motivo]
            : ['motivo' => $this->motivo, 'apartados' => $this->apartados];
    }
}
