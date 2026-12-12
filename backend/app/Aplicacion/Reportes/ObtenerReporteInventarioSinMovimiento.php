<?php

declare(strict_types=1);

namespace App\Aplicacion\Reportes;

use App\Modules\Inventario\Dtos\ConsultarInventarioSinMovimientoDto;
use App\Modules\Inventario\Metricas\ReporteInventarioSinMovimiento;
use App\Modules\Metricas\Services\CrearContextoMetricas;

final readonly class ObtenerReporteInventarioSinMovimiento
{
    public function __construct(private CrearContextoMetricas $contextos, private ReporteInventarioSinMovimiento $reporte) {}

    /** @return array{data: array{detalle: list<array<string, mixed>>, totales: array<string, mixed>}, meta: array{page: int, rows: int, total: int, filtros_aplicados: object, permisos: array{exportar: bool}}} */
    /** @return array{data: array{detalle: list<array<string, mixed>>, totales: array<string, mixed>}, meta: array{page: int, rows: int, total: int, filtros_aplicados: object, permisos: array{exportar: bool}}} */
    public function ejecutar(ConsultarInventarioSinMovimientoDto $filtros): array
    {
        return $this->reporte->consultar($this->contextos->paraReporte($filtros->sucursalId), $filtros);
    }
}
