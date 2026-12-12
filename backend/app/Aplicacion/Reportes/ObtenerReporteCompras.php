<?php

declare(strict_types=1);

namespace App\Aplicacion\Reportes;

use App\Modules\Inventario\Dtos\ConsultarReporteComprasDto;
use App\Modules\Inventario\Metricas\ReporteCompras;
use App\Modules\Metricas\Services\CrearContextoMetricas;

final readonly class ObtenerReporteCompras
{
    public function __construct(private CrearContextoMetricas $contextos, private ReporteCompras $reporte) {}

    /** @return array{data: array<string, mixed>, meta: array{page: int, rows: int, total: int, filtros_aplicados: object, permisos: array{exportar: bool}}} */
    public function ejecutar(ConsultarReporteComprasDto $filtros): array
    {
        return $this->reporte->consultar($this->contextos->paraReporte($filtros->sucursalId, $filtros->desde, $filtros->hasta), $filtros);
    }
}
