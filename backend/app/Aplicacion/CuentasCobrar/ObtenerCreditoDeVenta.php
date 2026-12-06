<?php

declare(strict_types=1);

namespace App\Aplicacion\CuentasCobrar;

use App\Modules\CuentasCobrar\Models\CuentaCobrar;
use App\Modules\Nucleo\Support\DecimalApi;
use App\Modules\Tpv\Models\Venta;
use Carbon\CarbonInterface;

final class ObtenerCreditoDeVenta
{
    /** @return array{monto_credito: string, saldo_pendiente: string, fecha_vencimiento: ?string}|null */
    public function ejecutar(Venta $venta): ?array
    {
        $monto = DecimalApi::dinero((string) ($venta->getAttribute('monto_credito') ?? '0'));
        if ($monto === '0.00') {
            return null;
        }

        $cuenta = CuentaCobrar::query()->where('venta_id', $venta->id)->firstOrFail();

        $fecha = $cuenta->getAttribute('fecha_vencimiento');

        return [
            'monto_credito' => $monto,
            'saldo_pendiente' => $cuenta->getAttribute('estado') === 'anulada' ? '0.00' : DecimalApi::dinero((string) $cuenta->getAttribute('saldo_pendiente')),
            'fecha_vencimiento' => $fecha instanceof CarbonInterface ? $fecha->toDateString() : null,
        ];
    }
}
