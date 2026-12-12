<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Http\Controllers;

use App\Aplicacion\Reportes\ExportarReporteCsv;
use App\Aplicacion\Reportes\ObtenerReporteInventarioSinMovimiento;
use App\Aplicacion\Reportes\ObtenerReporteInventarioValorizado;
use App\Http\Controllers\Controller;
use App\Modules\Inventario\Dtos\ConsultarInventarioSinMovimientoDto;
use App\Modules\Inventario\Dtos\ConsultarInventarioValorizadoDto;
use App\Modules\Inventario\Http\Requests\ConsultarInventarioSinMovimientoRequest;
use App\Modules\Inventario\Http\Requests\ConsultarInventarioValorizadoRequest;
use App\Modules\Inventario\Http\Resources\ReporteInventarioResource;
use App\Modules\Nucleo\Models\Usuario;
use Illuminate\Http\JsonResponse;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

final class ReporteInventarioController extends Controller
{
    public function valorizado(ConsultarInventarioValorizadoRequest $request, ObtenerReporteInventarioValorizado $reporte): JsonResponse
    {
        $resultado = $reporte->ejecutar($request->toDto());
        $usuario = $request->user();
        $resultado['meta']['permisos']['exportar'] = $usuario instanceof Usuario && $usuario->tienePermiso('reportes.exportar');

        return ReporteInventarioResource::make($resultado)->response();
    }

    public function valorizadoExportar(ConsultarInventarioValorizadoRequest $request, ObtenerReporteInventarioValorizado $reporte, ExportarReporteCsv $exportar): BinaryFileResponse
    {
        $consulta = $request->toDto();
        $resultado = $reporte->ejecutar(new ConsultarInventarioValorizadoDto(1, ExportarReporteCsv::LIMITE, $consulta->sucursalId, $consulta->categoriaId, $consulta->texto, $consulta->soloConValor));

        return $exportar->ejecutar('inventario-valorizado', $resultado, ['producto', 'variante', 'sku', 'categoria', 'unidad', 'existencia', 'costo_promedio', 'valor'], ['existencia', 'costo_promedio', 'valor'], ['totales']);
    }

    public function sinMovimiento(ConsultarInventarioSinMovimientoRequest $request, ObtenerReporteInventarioSinMovimiento $reporte): JsonResponse
    {
        $resultado = $reporte->ejecutar($request->toDto());
        $usuario = $request->user();
        $resultado['meta']['permisos']['exportar'] = $usuario instanceof Usuario && $usuario->tienePermiso('reportes.exportar');

        return ReporteInventarioResource::make($resultado)->response();
    }

    public function sinMovimientoExportar(ConsultarInventarioSinMovimientoRequest $request, ObtenerReporteInventarioSinMovimiento $reporte, ExportarReporteCsv $exportar): BinaryFileResponse
    {
        $consulta = $request->toDto();
        $resultado = $reporte->ejecutar(new ConsultarInventarioSinMovimientoDto(1, ExportarReporteCsv::LIMITE, $consulta->sucursalId, $consulta->categoriaId, $consulta->texto, $consulta->dias));

        return $exportar->ejecutar('inventario-sin-movimiento', $resultado, ['producto', 'variante', 'sku', 'existencia', 'valor', 'ultimo_movimiento', 'dias_sin_movimiento'], ['existencia', 'valor', 'dias_sin_movimiento'], ['totales']);
    }
}
