<?php

declare(strict_types=1);

namespace App\Aplicacion\Caja;

use App\Modules\Configuracion\Models\ConfiguracionTenant;
use App\Modules\Nucleo\Support\Dinero;
use App\Modules\Tpv\Exceptions\NoHayEfectivoSuficienteException;
use App\Modules\Tpv\Models\CajaSesion;
use App\Modules\Tpv\Services\LibroCaja;
use Illuminate\Database\Eloquent\Builder;

final class ExigirEfectivoDisponible
{
    /** La Action llamadora ya bloqueó la caja. */
    public static function ejecutar(LibroCaja $libro, CajaSesion $caja, int $metodo, Dinero $importe, int $usuarioId): void
    {
        $saldo = $libro->asegurarSaldo($caja, $metodo, $usuarioId, static fn (Builder $consulta): Builder => $consulta->lockForUpdate());
        $disponible = Dinero::desde((string) $saldo->getAttribute('saldo_teorico'));
        if ($disponible->comparar($importe) < 0) {
            $ciego = (bool) ConfiguracionTenant::actual()?->getAttribute('cierre_ciego');
            throw new NoHayEfectivoSuficienteException($ciego ? null : $disponible->aCadena());
        }
    }
}
