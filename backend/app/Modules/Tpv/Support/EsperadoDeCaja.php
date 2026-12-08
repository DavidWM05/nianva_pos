<?php

declare(strict_types=1);

namespace App\Modules\Tpv\Support;

use App\Modules\Configuracion\Models\ConfiguracionTenant;
use App\Modules\Nucleo\Models\Usuario;
use Illuminate\Http\Request;

/**
 * D25: el esperado de la caja (teórico, diferencia y ventas del sistema) lo ve todo el que ve la
 * caja, salvo con el cierre ciego encendido: entonces solo quien tiene caja.ver_esperado. Solo se
 * oculta en la respuesta; el servidor lo sigue calculando y guardando.
 */
final class EsperadoDeCaja
{
    private const MEMO = 'tpv.esperado_visible';

    public static function visiblePara(?Usuario $usuario): bool
    {
        return ! (bool) ConfiguracionTenant::actual()?->getAttribute('cierre_ciego')
            || ($usuario !== null && $usuario->tienePermiso('caja.ver_esperado'));
    }

    /** Lo mismo, una sola vez por petición: lo consultan varios Resources de la misma respuesta. */
    public static function visible(Request $request): bool
    {
        $memo = $request->attributes->get(self::MEMO);
        if (is_bool($memo)) {
            return $memo;
        }
        $usuario = $request->user();
        $visible = self::visiblePara($usuario instanceof Usuario ? $usuario : null);
        $request->attributes->set(self::MEMO, $visible);

        return $visible;
    }
}
