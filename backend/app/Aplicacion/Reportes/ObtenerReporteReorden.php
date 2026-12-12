<?php

declare(strict_types=1);

namespace App\Aplicacion\Reportes;

use App\Modules\Inventario\Dtos\ConsultarReordenDto;
use App\Modules\Inventario\Metricas\ReporteReorden;
use App\Modules\Metricas\Services\CrearContextoMetricas;

final readonly class ObtenerReporteReorden
{
    public function __construct(private CrearContextoMetricas $contextos, private ReporteReorden $reporte) {}

    /** @return array{data: array{detalle: list<array<string, mixed>>, totales: array<string, mixed>}, meta: array{page: int, rows: int, total: int, filtros_aplicados: object, permisos: array{exportar: bool}}} */
    public function ejecutar(ConsultarReordenDto $filtros): array
    {
        return $this->reporte->consultar($this->contextos->paraReporte($filtros->sucursalId), $filtros);
    }
}
