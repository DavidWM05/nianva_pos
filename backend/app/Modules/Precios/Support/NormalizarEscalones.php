<?php

declare(strict_types=1);

namespace App\Modules\Precios\Support;

use App\Modules\Nucleo\Support\Cantidad;
use App\Modules\Nucleo\Support\Dinero;
use App\Modules\Precios\Dtos\GuardarEscalonesDto;
use App\Modules\Precios\Exceptions\EscalonesInvalidosException;

final class NormalizarEscalones
{
    /** @param array<int,array{cantidad_minima: string|int|float, precio: string|int|float}> $ordenados */
    public static function ejecutar(array $ordenados): GuardarEscalonesDto
    {
        uasort($ordenados, static fn (array $a, array $b): int => Cantidad::milesimas($a['cantidad_minima']) <=> Cantidad::milesimas($b['cantidad_minima']));
        $previo = null;
        $resultado = [];
        foreach ($ordenados as $indice => $escalon) {
            $cantidad = Cantidad::cadena($escalon['cantidad_minima']);
            $precio = Dinero::desde((string) $escalon['precio']);
            if ($previo !== null && ($cantidad === $previo['cantidad_minima'] || $precio->comparar(Dinero::desde($previo['precio'])) >= 0)) {
                throw new EscalonesInvalidosException($indice);
            }
            $previo = ['cantidad_minima' => $cantidad, 'precio' => $precio->aCadena()];
            $resultado[] = $previo;
        }

        return new GuardarEscalonesDto($resultado);
    }
}
