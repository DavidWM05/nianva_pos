<?php

declare(strict_types=1);

namespace App\Modules\Tpv\Http\Controllers;

use App\Aplicacion\Reportes\ExportarReporteCsv;
use App\Aplicacion\Reportes\ObtenerReporteVentasCajeros;
use App\Http\Controllers\Controller;
use App\Modules\Inventario\Http\Resources\ReporteInventarioResource;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Tpv\Dtos\ConsultarVentasCajerosDto;
use App\Modules\Tpv\Http\Requests\ConsultarVentasCajerosRequest;
use Illuminate\Http\JsonResponse;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

final class ReporteVentasCajerosController extends Controller
{
    public function reporte(ConsultarVentasCajerosRequest $r, ObtenerReporteVentasCajeros $a): JsonResponse
    {
        $x = $a->ejecutar($r->toDto());
        $u = $r->user();
        $x['meta']['permisos']['exportar'] = $u instanceof Usuario && $u->tienePermiso('reportes.exportar');

        return ReporteInventarioResource::make($x)->response();
    }

    public function exportar(ConsultarVentasCajerosRequest $r, ObtenerReporteVentasCajeros $a, ExportarReporteCsv $e): BinaryFileResponse
    {
        $c = $r->toDto();

        return $e->ejecutar('ventas-cajeros', $a->ejecutar(new ConsultarVentasCajerosDto(1, ExportarReporteCsv::LIMITE, $c->sucursalId, $c->desde, $c->hasta)), ['usuario_nombre', 'compras', 'total', 'ticket_promedio', 'devoluciones', 'importe_devoluciones', 'neto'], ['compras', 'total', 'ticket_promedio', 'devoluciones', 'importe_devoluciones', 'neto'], []);
    }
}
