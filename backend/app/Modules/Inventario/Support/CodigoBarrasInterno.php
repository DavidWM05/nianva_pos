<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Support;

use App\Modules\Inventario\Models\Presentacion;
use App\Modules\Inventario\Models\ProductoVariante;

/**
 * D12: EAN-13 interno con prefijo 2 (circulación restringida, como pos_lite), único en el tenant
 * entre variantes y presentaciones. Lo usan la importación del catálogo y el alta rápida.
 */
final class CodigoBarrasInterno
{
    public static function generar(int $tenant): string
    {
        do {
            $base = '2'.random_int(10000000000, 99999999999);
            $suma = 0;
            foreach (str_split($base) as $indice => $digito) {
                $suma += (int) $digito * ($indice % 2 === 0 ? 1 : 3);
            }
            $codigo = $base.((10 - $suma % 10) % 10);
        } while (ProductoVariante::query()->where('tenant_id', $tenant)->where('codigo_barras', $codigo)->exists()
            || Presentacion::query()->where('tenant_id', $tenant)->where('codigo_barras', $codigo)->exists());

        return $codigo;
    }
}
