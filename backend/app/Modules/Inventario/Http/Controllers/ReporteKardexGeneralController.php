<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Http\Controllers;

use App\Aplicacion\Reportes\ExportarReporteCsv;
use App\Aplicacion\Reportes\ObtenerReporteKardexGeneral;
use App\Http\Controllers\Controller;
use App\Modules\Inventario\Dtos\ConsultarKardexGeneralDto;
use App\Modules\Inventario\Http\Requests\ConsultarKardexGeneralRequest;
use App\Modules\Inventario\Http\Resources\ReporteInventarioResource;
use App\Modules\Nucleo\Models\Usuario;
use Illuminate\Http\JsonResponse;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

final class ReporteKardexGeneralController extends Controller
{
    public function reporte(ConsultarKardexGeneralRequest $request, ObtenerReporteKardexGeneral $reporte): JsonResponse
    {
        $r = $reporte->ejecutar($request->toDto());
        $u = $request->user();
        $r['meta']['permisos']['exportar'] = $u instanceof Usuario && $u->tienePermiso('reportes.exportar');

        return ReporteInventarioResource::make($r)->response();
    }

    public function exportar(ConsultarKardexGeneralRequest $request, ObtenerReporteKardexGeneral $reporte, ExportarReporteCsv $exportar): BinaryFileResponse
    {
        $c = $request->toDto();
        $r = $reporte->ejecutar(new ConsultarKardexGeneralDto(1, ExportarReporteCsv::LIMITE, $c->sucursalId, $c->desde, $c->hasta, $c->tipo, $c->varianteId, $c->usuarioId, $c->texto));

        return $exportar->ejecutar('inventario-kardex', $r, ['fecha', 'sucursal_nombre', 'producto', 'variante', 'sku', 'tipo', 'motivo', 'cantidad', 'stock_despues', 'costo', 'documento_tipo', 'documento_folio', 'lote_codigo', 'usuario_nombre'], ['cantidad', 'stock_despues', 'costo'], []);
    }
}
