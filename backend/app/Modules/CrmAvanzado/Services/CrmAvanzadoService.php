<?php

namespace App\Modules\CrmAvanzado\Services;

use App\Modules\Crm\Models\Cliente;
use App\Modules\CrmAvanzado\Exceptions\AjustePuntosInvalidoException;
use App\Modules\CrmAvanzado\Exceptions\PuntosInsuficientesException;
use App\Modules\CrmAvanzado\Exceptions\PuntosNoGeneradosException;
use App\Modules\CrmAvanzado\Models\LoyaltyTransaccion;
use App\Modules\Tpv\Models\Venta;
use Illuminate\Support\Facades\DB;

class CrmAvanzadoService
{
    public function calcularSegmento(int $clienteId): string
    {
        $ventas = Venta::where('cliente_id', $clienteId)->count();
        $ultimaVenta = Venta::where('cliente_id', $clienteId)
            ->where('estado', 'completada')
            ->latest('fecha')
            ->first();

        return $this->segmentoPorActividad($ventas, $ultimaVenta === null ? null : (string) $ultimaVenta->getRawOriginal('fecha'), now()->subMonth()->toDateTimeString());
    }

    /** @return 'nuevo'|'inactivo'|'vip'|'frecuente' */
    public function segmentoPorActividad(int $ventas, ?string $ultimaCompletada, string $limite): string
    {
        if ($ventas === 0) {
            return 'nuevo';
        }

        if ($ultimaCompletada !== null && $ultimaCompletada < $limite) {
            return 'inactivo';
        }

        if ($ventas >= 5) {
            return 'vip';
        }

        return 'frecuente';
    }

    public function recalcularSegmentos(): int
    {
        $clientes = Cliente::all();
        $contador = 0;

        foreach ($clientes as $cliente) {
            $segmento = $this->calcularSegmento($cliente->id);
            $cliente->update(['segmento' => $segmento]);
            $contador++;
        }

        return $contador;
    }

    /**
     * Registrar puntos de fidelidad por compra.
     * Tasa: 1 punto por cada 10 de total (configurable via $tasa).
     */
    public function registrarPuntosPorVenta(Venta $venta, int $tasa = 10): LoyaltyTransaccion
    {
        $puntos = (int) floor((float) $venta->total / $tasa);

        if ($puntos <= 0) {
            throw new PuntosNoGeneradosException;
        }

        return DB::transaction(function () use ($venta, $puntos) {
            /** @var Cliente $cliente */
            $cliente = $venta->cliente;

            $transaccion = LoyaltyTransaccion::create([
                'tenant_id' => $venta->tenant_id,
                'cliente_id' => $cliente->id,
                'tipo' => 'ganados',
                'puntos' => $puntos,
                'referencia_tabla' => 'ventas',
                'referencia_id' => $venta->id,
                'expira_en' => now()->addYear()->toDateString(),
            ]);

            $cliente->increment('puntos_loyalty', $puntos);
            $cliente->increment('puntos_acumulados', $puntos);

            return $transaccion;
        });
    }

    /**
     * Ajuste manual de puntos (positivo o negativo).
     */
    public function ajustarPuntos(int $clienteId, int $puntos, string $motivo): LoyaltyTransaccion
    {
        if ($puntos === 0) {
            throw new AjustePuntosInvalidoException;
        }

        return DB::transaction(function () use ($clienteId, $puntos) {
            $cliente = Cliente::findOrFail($clienteId);

            if ($puntos < 0 && ($cliente->puntos_loyalty + $puntos) < 0) {
                throw new PuntosInsuficientesException($cliente->puntos_loyalty);
            }

            $transaccion = LoyaltyTransaccion::create([
                'tenant_id' => $cliente->tenant_id,
                'cliente_id' => $cliente->id,
                'tipo' => 'ajuste',
                'puntos' => $puntos,
                'referencia_tabla' => 'ajuste',
                'referencia_id' => null,
            ]);

            $cliente->increment('puntos_loyalty', $puntos);

            if ($puntos > 0) {
                $cliente->increment('puntos_acumulados', $puntos);
            }

            return $transaccion;
        });
    }
}
