<?php

declare(strict_types=1);

namespace App\Modules\Tpv\Support;

use App\Modules\Configuracion\Models\ConfiguracionTenant;
use App\Modules\Tpv\Exceptions\EtiquetaBasculaInvalidaException;

/**
 * D20: lee una etiqueta de báscula EAN-13 de circulación restringida:
 * prefijo (2 dígitos) · PLU (4 o 5) · valor (6 o 5) · dígito verificador.
 * El valor son gramos (peso) o centavos (importe), según el negocio.
 */
final readonly class EtiquetaBascula
{
    /** @param 'peso'|'importe' $tipoValor */
    private function __construct(public string $plu, public int $valor, public string $tipoValor) {}

    /**
     * Null si el código no tiene la forma de etiqueta del negocio (apagado, otra longitud, letras
     * o prefijo fuera del rango). Con la forma correcta y el verificador mal, lanza la excepción.
     */
    public static function leer(string $codigo, ConfiguracionTenant $configuracion): ?self
    {
        if (! $configuracion->peso_variable_activo || preg_match('/\A[0-9]{13}\z/', $codigo) !== 1) {
            return null;
        }
        $prefijo = (int) substr($codigo, 0, 2);
        if ($prefijo < $configuracion->peso_variable_prefijo_desde || $prefijo > $configuracion->peso_variable_prefijo_hasta) {
            return null;
        }
        if (self::verificador(substr($codigo, 0, 12)) !== (int) $codigo[12]) {
            throw new EtiquetaBasculaInvalidaException('digito_verificador');
        }
        $digitos = $configuracion->peso_variable_digitos_plu;
        $plu = ltrim(substr($codigo, 2, $digitos), '0');

        return new self(
            $plu === '' ? '0' : $plu,
            (int) substr($codigo, 2 + $digitos, 10 - $digitos),
            $configuracion->peso_variable_valor === 'importe' ? 'importe' : 'peso',
        );
    }

    private static function verificador(string $doce): int
    {
        $suma = 0;
        foreach (str_split($doce) as $indice => $digito) {
            $suma += (int) $digito * ($indice % 2 === 0 ? 1 : 3);
        }

        return (10 - $suma % 10) % 10;
    }

    /**
     * La cantidad en milésimas de la unidad de venta. Con peso es exacta (gramos = milésimas de
     * kg). Con importe es importe / precio, redondeada a 3 decimales con la mitad hacia arriba:
     * el total de la línea puede diferir de la etiqueta hasta 0.0005 × precio.
     */
    public function milesimas(int $precioCentavos): int
    {
        if ($this->tipoValor === 'peso') {
            return $this->valor;
        }

        return intdiv(2 * $this->valor * 1000 + $precioCentavos, 2 * $precioCentavos);
    }
}
