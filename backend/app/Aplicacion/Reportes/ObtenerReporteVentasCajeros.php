<?php

declare(strict_types=1);

namespace App\Aplicacion\Reportes;

use App\Modules\Metricas\Reportes\ReporteVentasCajeros;
use App\Modules\Metricas\Services\CrearContextoMetricas;
use App\Modules\Tpv\Dtos\ConsultarVentasCajerosDto;

final readonly class ObtenerReporteVentasCajeros
{
    public function __construct(private CrearContextoMetricas $contextos, private ReporteVentasCajeros $reporte) {}

    /** @return array{data: array<string, mixed>, meta: array{page: int, rows: int, total: int, filtros_aplicados: object, permisos: array{exportar: bool}}} */
    public function ejecutar(ConsultarVentasCajerosDto $f): array
    {
        return $this->reporte->consultar($this->contextos->paraReporte($f->sucursalId, $f->desde, $f->hasta), $f);
    }
}
