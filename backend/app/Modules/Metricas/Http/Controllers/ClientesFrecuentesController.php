<?php

declare(strict_types=1);

namespace App\Modules\Metricas\Http\Controllers;

use App\Aplicacion\Reportes\ExportarReporteCsv;
use App\Aplicacion\Reportes\ObtenerReporteClientesFrecuentes;
use App\Http\Controllers\Controller;
use App\Modules\Inventario\Http\Resources\ReporteInventarioResource;
use App\Modules\Metricas\Dtos\ConsultarClientesFrecuentesDto;
use App\Modules\Metricas\Http\Requests\ConsultarClientesFrecuentesRequest;
use App\Modules\Nucleo\Models\Usuario;
use Illuminate\Http\JsonResponse;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

final class ClientesFrecuentesController extends Controller
{
    public function reporte(ConsultarClientesFrecuentesRequest $r, ObtenerReporteClientesFrecuentes $a): JsonResponse
    {
        $x = $a->ejecutar($r->toDto());
        $u = $r->user();
        $x['meta']['permisos']['exportar'] = $u instanceof Usuario && $u->tienePermiso('reportes.exportar');

        return ReporteInventarioResource::make($x)->response();
    }

    public function exportar(ConsultarClientesFrecuentesRequest $r, ObtenerReporteClientesFrecuentes $a, ExportarReporteCsv $e): BinaryFileResponse
    {
        $c = $r->toDto();

        return $e->ejecutar('clientes-frecuentes', $a->ejecutar(new ConsultarClientesFrecuentesDto(1, ExportarReporteCsv::LIMITE, $c->sucursalId, $c->desde, $c->hasta, $c->minimoCompras)), ['cliente_nombre', 'compras', 'total', 'ticket_promedio', 'ultima_compra', 'dias_desde_ultima'], ['compras', 'total', 'ticket_promedio', 'dias_desde_ultima'], []);
    }
}
