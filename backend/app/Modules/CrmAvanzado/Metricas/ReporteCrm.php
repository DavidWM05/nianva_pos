<?php

declare(strict_types=1);

namespace App\Modules\CrmAvanzado\Metricas;

use App\Modules\Crm\Models\Cliente;
use App\Modules\CrmAvanzado\Models\LoyaltyTransaccion;
use App\Modules\CrmAvanzado\Services\CrmAvanzadoService;
use App\Modules\Nucleo\Dtos\ConsultarReporteTenantDto;
use App\Modules\Nucleo\Scopes\SucursalScope;
use App\Modules\Tpv\Models\Venta;

final readonly class ReporteCrm
{
    public function __construct(private CrmAvanzadoService $crmAvanzadoService) {}

    /** @return array{data: array<string, mixed>, meta: array{page: int, rows: int, total: int, filtros_aplicados: object, permisos: array{exportar: bool}}} */
    public function consultar(int $tenantId, ConsultarReporteTenantDto $filtros): array
    {
        // 1. Segmentos — calcular al vuelo
        $actividad = Venta::query()->withoutGlobalScope(SucursalScope::class)->where('tenant_id', $tenantId)
            ->whereNotNull('cliente_id')
            ->selectRaw("cliente_id, count(*) as ventas, max(case when estado = 'completada' then fecha end) as ultima_completada")
            ->groupBy('cliente_id')->get()->keyBy('cliente_id');
        $segmentos = ['nuevo' => 0, 'frecuente' => 0, 'vip' => 0, 'inactivo' => 0];
        $limite = now()->subMonth()->toDateTimeString();
        foreach (Cliente::query()->where('tenant_id', $tenantId)->select('id')->cursor() as $cliente) {
            $fila = $actividad->get($cliente->id);
            $ultima = $fila?->getAttribute('ultima_completada');
            $segmento = $this->crmAvanzadoService->segmentoPorActividad((int) ($fila?->getAttribute('ventas') ?? 0), $ultima === null ? null : (string) $ultima, $limite);
            $segmentos[$segmento]++;
        }

        // 3. Loyalty
        $puntosGanados = (int) LoyaltyTransaccion::where('tenant_id', $tenantId)
            ->where('tipo', 'ganados')->sum('puntos');
        $puntosCanjeados = abs((int) LoyaltyTransaccion::where('tenant_id', $tenantId)
            ->where('tipo', 'canjeados')->sum('puntos'));
        $puntosVencidos = abs((int) LoyaltyTransaccion::where('tenant_id', $tenantId)
            ->where('tipo', 'vencidos')->sum('puntos'));
        $saldoActual = (int) Cliente::where('tenant_id', $tenantId)->sum('puntos_loyalty');

        return ['data' => [
            /** @var array{nuevo: int, frecuente: int, vip: int, inactivo: int} */
            'clientes_por_segmento' => $segmentos,
            'loyalty' => [
                'puntos_ganados_total' => $puntosGanados,
                'puntos_canjeados_total' => $puntosCanjeados,
                'puntos_vencidos_total' => $puntosVencidos,
                'saldo_actual_total' => $saldoActual,
            ],
        ], 'meta' => [
            'page' => $filtros->pagina,
            'rows' => $filtros->filas,
            'total' => 0,
            /** @var array<string, string> */
            'filtros_aplicados' => (object) [],
            'permisos' => ['exportar' => false],
        ]];
    }
}
