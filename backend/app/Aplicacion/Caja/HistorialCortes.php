<?php

declare(strict_types=1);

namespace App\Aplicacion\Caja;

use App\Modules\Gastos\Models\Gasto;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Scopes\SucursalScope;
use App\Modules\Nucleo\Support\SucursalOperacion;
use App\Modules\Tpv\Models\CajaSesion;
use App\Modules\Tpv\Models\MovimientoEfectivo;
use Illuminate\Database\Eloquent\Builder;

final class HistorialCortes
{
    /** @return Builder<CajaSesion> */
    public function consulta(Usuario $usuario, ?int $sucursal = null): Builder
    {
        $sucursal = SucursalOperacion::paraFiltro($usuario, $sucursal);

        return CajaSesion::query()->withoutGlobalScope(SucursalScope::class)
            ->when($sucursal !== null, fn (Builder $q) => $q->where('sucursal_id', $sucursal))
            ->when(! $usuario->tienePermiso('caja.ver_cortes'), fn (Builder $q) => $q->where('usuario_id', $usuario->id))
            ->with(['terminal', 'usuario', 'cierreMetodos.metodoPago']);
    }

    public function corte(Usuario $usuario, CajaSesion $caja): CajaSesion
    {
        return $this->consulta($usuario)->findOrFail($caja->id);
    }

    public function detalle(Usuario $usuario, CajaSesion $referencia, bool $esperado): CajaSesion
    {
        $caja = $this->corte($usuario, $referencia);
        if ($esperado) {
            $caja->load(['movimientos', 'ventas']);
        }

        $caja->setRelation('gastosDelCorte', Gasto::query()->where('caja_sesion_id', $caja->id)->with(['categoria', 'cajaSesion'])->orderBy('id')->get());
        $caja->setRelation('efectivoDelCorte', MovimientoEfectivo::query()->where('caja_sesion_id', $caja->id)->orderBy('id')->get());

        return $caja;
    }
}
