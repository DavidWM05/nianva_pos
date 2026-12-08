<?php

declare(strict_types=1);

namespace App\Modules\Tpv\Exceptions;

use App\Modules\Nucleo\Exceptions\ExcepcionNegocio;

/**
 * D22: el código tiene la forma de una etiqueta de báscula pero no se puede vender: el dígito
 * verificador no coincide (lectura dañada), no hay variante activa con su PLU o el producto no
 * tiene precio para convertir el importe. Es 422 y no 404 para que el TPV no ofrezca dar de alta
 * un producto con el código de la etiqueta.
 */
final class EtiquetaBasculaInvalidaException extends ExcepcionNegocio
{
    /** @param 'digito_verificador'|'plu'|'precio' $motivo */
    public function __construct(public readonly string $motivo, public readonly ?string $plu = null)
    {
        parent::__construct(match ($motivo) {
            'digito_verificador' => 'La etiqueta de báscula no es válida: el dígito verificador no coincide. Vuelve a escanearla.',
            'plu' => 'No hay un producto activo con el PLU '.$plu.' de la etiqueta de báscula.',
            'precio' => 'El producto del PLU '.$plu.' no tiene precio para convertir el importe de la etiqueta.',
        });
    }

    public function errorCode(): string
    {
        return 'etiqueta_bascula_invalida';
    }

    public function status(): int
    {
        return 422;
    }

    /** @return array<string, mixed> */
    public function contexto(): array
    {
        return ['motivo' => $this->motivo, 'plu' => $this->plu];
    }
}
