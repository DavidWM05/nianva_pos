<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Http\Controllers;

use App\Aplicacion\Inventario\AsignarStockMinimo;
use App\Aplicacion\Reportes\ExportarReporteCsv;
use App\Aplicacion\Reportes\ObtenerReporteReorden;
use App\Http\Controllers\Controller;
use App\Modules\Inventario\Dtos\ConsultarReordenDto;
use App\Modules\Inventario\Http\Requests\AsignarStockMinimoRequest;
use App\Modules\Inventario\Http\Requests\ConsultarReordenRequest;
use App\Modules\Inventario\Http\Resources\AsignarStockMinimoResource;
use App\Modules\Inventario\Http\Resources\ReporteInventarioResource;
use App\Modules\Nucleo\Models\Usuario;
use Illuminate\Http\JsonResponse;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

final class ReporteReordenController extends Controller
{
    public function reorden(ConsultarReordenRequest $request, ObtenerReporteReorden $reporte): JsonResponse
    {
        $resultado = $reporte->ejecutar($request->toDto());
        $usuario = $request->user();
        $resultado['meta']['permisos']['exportar'] = $usuario instanceof Usuario && $usuario->tienePermiso('reportes.exportar');

        return ReporteInventarioResource::make($resultado)->response();
    }

    public function exportar(ConsultarReordenRequest $request, ObtenerReporteReorden $reporte, ExportarReporteCsv $exportar): BinaryFileResponse
    {
        $c = $request->toDto();
        $resultado = $reporte->ejecutar(new ConsultarReordenDto(1, ExportarReporteCsv::LIMITE, $c->sucursalId, $c->categoriaId, $c->proveedorId, $c->texto));

        return $exportar->ejecutar('inventario-reorden', $resultado, ['producto', 'variante', 'sku', 'unidad', 'existencia', 'minimo', 'sugerido', 'ultimo_costo', 'ultimo_proveedor'], ['existencia', 'minimo', 'sugerido', 'ultimo_costo'], ['totales']);
    }

    public function asignar(AsignarStockMinimoRequest $request, AsignarStockMinimo $accion): JsonResponse
    {
        return AsignarStockMinimoResource::make($accion->ejecutar($request->toDto()))->response();
    }
}
