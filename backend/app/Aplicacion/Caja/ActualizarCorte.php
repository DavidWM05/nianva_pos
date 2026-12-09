<?php

declare(strict_types=1);

namespace App\Aplicacion\Caja;

use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Scopes\SucursalScope;
use App\Modules\Nucleo\Scopes\TenantScopeViaRelacion;
use App\Modules\Nucleo\Support\Dinero;
use App\Modules\Tpv\Dtos\ConciliarCorteDto;
use App\Modules\Tpv\Dtos\RevisarCorteDto;
use App\Modules\Tpv\Exceptions\CorteNoConciliableException;
use App\Modules\Tpv\Models\CajaCierreMetodo;
use App\Modules\Tpv\Models\CajaSesion;
use Illuminate\Support\Facades\DB;

final class ActualizarCorte
{
    public function __construct(private readonly HistorialCortes $historial) {}

    public function conciliar(CajaSesion $referencia, Usuario $usuario, ConciliarCorteDto $dto): CajaCierreMetodo
    {
        $accesible = $this->historial->corte($usuario, $referencia);

        return DB::transaction(function () use ($accesible, $usuario, $dto): CajaCierreMetodo {
            $caja = $this->bloquearCorte($accesible);
            $metodo = $caja->cierreMetodos()->where('metodo_pago_id', $dto->metodoPagoId)->lockForUpdate()->firstOrFail();
            $metodo->load('metodoPago');
            if ($metodo->metodoPago?->getAttribute('tipo') === 'efectivo') {
                throw new CorteNoConciliableException('metodo_efectivo');
            }

            $confirmado = Dinero::desde($dto->monto);
            $metodo->update([
                'monto_conciliado' => $confirmado->aCadena(),
                'diferencia_conciliada' => $confirmado->restar(Dinero::desde((string) $metodo->total_teorico))->aCadena(),
                'conciliado_por' => $usuario->id,
                'conciliado_en' => now(),
                'nota_conciliacion' => $dto->nota,
            ]);

            return $metodo;
        });
    }

    public function revisar(CajaSesion $referencia, Usuario $usuario, RevisarCorteDto $dto): CajaSesion
    {
        $accesible = $this->historial->corte($usuario, $referencia);

        return DB::transaction(function () use ($accesible, $usuario, $dto): CajaSesion {
            $caja = $this->bloquearCorte($accesible);
            $caja->update(['revisado_por' => $usuario->id, 'revisado_en' => now(), 'nota_revision' => $dto->nota]);

            return $caja;
        });
    }

    private function bloquearCorte(CajaSesion $referencia): CajaSesion
    {
        $caja = CajaSesion::query()->withoutGlobalScope(SucursalScope::class)->withoutGlobalScope(TenantScopeViaRelacion::class)
            ->where('sucursal_id', $referencia->sucursal_id)->lockForUpdate()->findOrFail($referencia->id);
        if ($caja->estado !== 'cerrada') {
            throw new CorteNoConciliableException('caja_abierta');
        }

        return $caja;
    }
}
