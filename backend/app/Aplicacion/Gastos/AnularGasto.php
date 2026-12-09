<?php

declare(strict_types=1);

namespace App\Aplicacion\Gastos;

use App\Modules\Gastos\Dtos\AnularGastoDto;
use App\Modules\Gastos\Exceptions\GastoNoAnulableException;
use App\Modules\Gastos\Models\Gasto;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Scopes\SucursalScope;
use App\Modules\Nucleo\Support\SucursalOperacion;
use App\Modules\Tpv\Models\CajaMovimiento;
use App\Modules\Tpv\Models\CajaSesion;
use App\Modules\Tpv\Services\LibroCaja;
use Illuminate\Support\Facades\DB;

final class AnularGasto
{
    public function __construct(private readonly LibroCaja $libro) {}

    public function ejecutar(Gasto $referencia, AnularGastoDto $dto, Usuario $usuario): Gasto
    {
        SucursalOperacion::paraEscritura($usuario, (int) $referencia->sucursal_id);

        return DB::transaction(function () use ($referencia, $dto, $usuario): Gasto {
            $caja = CajaSesion::query()->withoutGlobalScope(SucursalScope::class)->where('sucursal_id', $referencia->sucursal_id)
                ->lockForUpdate()->whereKey($referencia->caja_sesion_id)->firstOrFail();
            $gasto = Gasto::query()->where('caja_sesion_id', $caja->id)->lockForUpdate()->findOrFail($referencia->id);
            if ($caja->estado !== 'abierta') {
                throw new GastoNoAnulableException('caja_cerrada');
            }
            if ($gasto->estado !== 'activo') {
                throw new GastoNoAnulableException('ya_anulado');
            }

            $asiento = CajaMovimiento::query()->where('caja_sesion_id', $caja->id)
                ->where('referencia_tabla', 'gastos')->where('referencia_id', $gasto->id)->where('tipo', 'gasto')->sole();
            $this->libro->registrar($caja, 'reverso', (string) $gasto->monto, 'gastos', $gasto->id, $usuario->id, (int) $asiento->getAttribute('metodo_pago_id'));
            $gasto->update(['estado' => 'anulado', 'anulado_por' => $usuario->id, 'anulado_en' => now(), 'motivo_anulacion' => $dto->motivo]);

            return $gasto;
        });
    }
}
