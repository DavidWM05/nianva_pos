<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Http\Controllers;

use App\Aplicacion\Reportes\ExportarReporteCsv;
use App\Aplicacion\Reportes\ObtenerReporteCompras;
use App\Http\Controllers\Controller;
use App\Modules\Inventario\Dtos\ConsultarReporteComprasDto;
use App\Modules\Inventario\Http\Requests\ConsultarReporteComprasRequest;
use App\Modules\Inventario\Http\Resources\ReporteInventarioResource;
use App\Modules\Nucleo\Models\Usuario;
use Illuminate\Http\JsonResponse;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

final class ReporteComprasController extends Controller
{
    public function reporte(ConsultarReporteComprasRequest $request, ObtenerReporteCompras $reporte): JsonResponse
    {
        $r = $reporte->ejecutar($request->toDto());
        $u = $request->user();
        $r['meta']['permisos']['exportar'] = $u instanceof Usuario && $u->tienePermiso('reportes.exportar');

        return ReporteInventarioResource::make($r)->response();
    }

    public function exportar(ConsultarReporteComprasRequest $request, ObtenerReporteCompras $reporte, ExportarReporteCsv $exportar): BinaryFileResponse
    {
        $c = $request->toDto();
        $r = $reporte->ejecutar(new ConsultarReporteComprasDto(1, ExportarReporteCsv::LIMITE, $c->sucursalId, $c->desde, $c->hasta, $c->proveedorId, $c->usuarioId));

        return $exportar->ejecutar('compras', $r, ['fecha', 'folio', 'proveedor_nombre', 'sucursal_nombre', 'usuario_nombre', 'lineas', 'subtotal', 'descuento', 'impuestos', 'total'], ['lineas', 'subtotal', 'descuento', 'impuestos', 'total'], ['totales', 'por_proveedor']);
    }
}
