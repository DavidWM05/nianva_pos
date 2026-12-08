<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Support;

use App\Modules\Inventario\Exceptions\UnidadPiezaNoExisteException;
use App\Modules\Inventario\Exceptions\UnidadVarianteConMovimientosException;
use App\Modules\Inventario\Models\ProductoVariante;
use Illuminate\Support\Facades\DB;

/**
 * DAT-03: la unidad que guarda la foto de una línea. Es la de la variante; si no tiene, la
 * variante se vende en la «Pieza» global (`pz`, sembrada en la migración de unidades). Es el
 * único lugar que decide esto: las Actions y los servicios no completan la unidad por su cuenta.
 *
 * Lee unidades_medida por tabla porque UnidadesMedida es una extensión y Inventario (base) no
 * depende de ella; producto_variantes ya referencia esa tabla por llave foránea.
 */
final class UnidadDeVariante
{
    public const ABREVIATURA_PIEZA = 'pz';

    /** @throws UnidadPiezaNoExisteException si la variante no tiene unidad y no existe «Pieza». */
    public static function idPara(ProductoVariante $variante): int
    {
        $propia = $variante->getAttribute('unidad_medida_id');
        if ($propia !== null) {
            return (int) $propia;
        }

        $pieza = DB::table('unidades_medida')
            ->whereNull('tenant_id')
            ->where('abreviatura', self::ABREVIATURA_PIEZA)
            ->value('id');

        if ($pieza === null) {
            throw new UnidadPiezaNoExisteException((int) $variante->getKey());
        }

        return (int) $pieza;
    }

    /**
     * D5: una variante acepta cantidades con decimales si su unidad es fraccionaria. es_granel
     * es el dato derivado que leen las reglas de cantidad (CantidadDeVariante, PresentacionDeVariante).
     */
    public static function esFraccionaria(int $unidadId): bool
    {
        return DB::table('unidades_medida')->where('id', $unidadId)->value('tipo') === 'fraccionario';
    }

    /** D5: al cambiar el tipo de una unidad, sus variantes heredan el nuevo es_granel. */
    public static function sincronizarGranel(int $unidadId): void
    {
        DB::table('producto_variantes')
            ->where('unidad_medida_id', $unidadId)
            ->update(['es_granel' => self::esFraccionaria($unidadId)]);
    }

    /**
     * D5: con movimientos en el kardex, la existencia ya se contó en su unidad; cambiarla
     * cambiaría su significado. Mandar la misma unidad no es un cambio.
     *
     * @throws UnidadVarianteConMovimientosException
     */
    public static function exigirCambioPermitido(ProductoVariante $variante, ?int $nueva): void
    {
        $actual = $variante->getAttribute('unidad_medida_id');
        if (($actual === null ? null : (int) $actual) === $nueva || ! self::tieneMovimientos((int) $variante->getKey())) {
            return;
        }

        throw new UnidadVarianteConMovimientosException((int) $variante->getKey());
    }

    public static function tieneMovimientos(int $varianteId): bool
    {
        return DB::table('kardex')->where('variante_id', $varianteId)->exists();
    }
}
