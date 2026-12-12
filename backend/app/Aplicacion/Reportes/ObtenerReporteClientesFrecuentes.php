<?php

declare(strict_types=1);

namespace App\Aplicacion\Reportes;

use App\Modules\Crm\Models\Cliente;
use App\Modules\Metricas\Dtos\ConsultarClientesFrecuentesDto;
use App\Modules\Metricas\Reportes\ReporteClientesFrecuentes;
use App\Modules\Metricas\Services\CrearContextoMetricas;

final readonly class ObtenerReporteClientesFrecuentes
{
    public function __construct(private CrearContextoMetricas $contextos, private ReporteClientesFrecuentes $reporte) {}

    /** @return array{data: array<string, mixed>, meta: array{page: int, rows: int, total: int, filtros_aplicados: object, permisos: array{exportar: bool}}} */
    public function ejecutar(ConsultarClientesFrecuentesDto $f): array
    {
        $sistema = array_values(Cliente::where('es_sistema', true)->pluck('id')->map(fn ($id) => (int) $id)->all());
        $r = $this->reporte->consultar($this->contextos->paraReporte($f->sucursalId, $f->desde, $f->hasta), $f, $sistema);
        $ids = array_column($r['data']['detalle'], 'cliente_id');
        $nombres = Cliente::whereIn('id', $ids)->pluck('nombre', 'id');
        foreach ($r['data']['detalle'] as &$fila) {
            $fila['cliente_nombre'] = $nombres->get($fila['cliente_id']);
        }

        return $r;
    }
}
