<?php

declare(strict_types=1);

namespace App\Aplicacion\Caja;

use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Scopes\SucursalScope;
use App\Modules\Nucleo\Support\Dinero;
use App\Modules\Tpv\Dtos\AnularMovimientoEfectivoDto;
use App\Modules\Tpv\Exceptions\MovimientoNoAnulableException;
use App\Modules\Tpv\Models\CajaMovimiento;
use App\Modules\Tpv\Models\CajaSesion;
use App\Modules\Tpv\Models\MovimientoEfectivo;
use App\Modules\Tpv\Services\LibroCaja;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

final class AnularMovimientoEfectivo
{
    public function __construct(private readonly LibroCaja $libro) {}

    public function ejecutar(string $ulid, AnularMovimientoEfectivoDto $dto, Usuario $usuario): MovimientoEfectivo
    {
        abort_unless(Str::isUlid($ulid), 404);

        $tenant = (int) $usuario->getAttribute('tenant_id');
        $sucursal = (int) $usuario->getAttribute('sucursal_id');
        $documento = MovimientoEfectivo::query()->where('tenant_id', $tenant)->where('ulid', $ulid)->firstOrFail();

        $operacion = function () use ($documento, $tenant, $sucursal, $dto, $usuario): MovimientoEfectivo {
            // Leer el documento antes de la transacción evita fijar una foto anterior al bloqueo de la caja.
            $caja = CajaSesion::query()->withoutGlobalScope(SucursalScope::class)->where('sucursal_id', $sucursal)
                ->lockForUpdate()->findOrFail($documento->caja_sesion_id);
            $movimiento = MovimientoEfectivo::query()->where('tenant_id', $tenant)
                ->where('caja_sesion_id', $caja->id)->lockForUpdate()->findOrFail($documento->id);

            if ($movimiento->estado === 'anulado') {
                throw new MovimientoNoAnulableException('ya_anulado');
            }
            if ($caja->getAttribute('estado') !== 'abierta') {
                throw new MovimientoNoAnulableException('caja_cerrada');
            }

            // El reverso usa el mismo método y el importe opuesto al asiento original.
            $asiento = CajaMovimiento::query()->where('caja_sesion_id', $caja->id)
                ->where('referencia_tabla', 'movimientos_efectivo')->where('referencia_id', $movimiento->id)
                ->where('tipo', $movimiento->tipo)->firstOrFail();
            $importe = Dinero::desde('0')->restar(Dinero::desde((string) $asiento->getAttribute('monto')));
            $metodo = (int) $asiento->getAttribute('metodo_pago_id');
            if ($movimiento->tipo === 'deposito') {
                ExigirEfectivoDisponible::ejecutar($this->libro, $caja, $metodo, Dinero::desde((string) $asiento->getAttribute('monto')), $usuario->id);
            }

            $this->libro->registrar($caja, 'reverso', $importe->aCadena(), 'movimientos_efectivo', $movimiento->id, $usuario->id, $metodo);
            $movimiento->update(['estado' => 'anulado', 'anulado_por' => $usuario->id, 'anulado_en' => now(), 'motivo_anulacion' => $dto->motivo]);

            return $movimiento;
        };

        return DB::transactionLevel() > 0 ? $operacion() : DB::transaction($operacion);
    }
}
