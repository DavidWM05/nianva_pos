<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Metricas;

use App\Modules\Inventario\Dtos\ConsultarReporteComprasDto;
use App\Modules\Inventario\Models\Compra;
use App\Modules\Metricas\Valores\ContextoMetricas;
use App\Modules\Nucleo\Support\DecimalApi;
use Illuminate\Database\Eloquent\Builder;

final class ReporteCompras
{
    /** @return array{data: array<string, mixed>, meta: array{page: int, rows: int, total: int, filtros_aplicados: object, permisos: array{exportar: bool}}} */
    public function consultar(ContextoMetricas $c, ConsultarReporteComprasDto $f): array
    {
        $base = Compra::query()->where('fecha', '>=', $c->periodo->inicioUtc)->where('fecha', '<', $c->periodo->finUtcExclusivo)
            ->when($f->sucursalId !== null, fn (Builder $q) => $q->where('sucursal_id', $f->sucursalId))
            ->when($f->proveedorId !== null, fn (Builder $q) => $q->where('proveedor_id', $f->proveedorId))
            ->when($f->usuarioId !== null, fn (Builder $q) => $q->where('usuario_id', $f->usuarioId));
        $totales = (clone $base)->selectRaw('count(*) as compras, coalesce(sum(total), 0) as total')->first();
        $grupos = (clone $base)->selectRaw('proveedor_id, count(*) as compras, coalesce(sum(total),0) as total')->with('proveedor:id,razon_social')->groupBy('proveedor_id')->orderByDesc('total')->get()->map(fn (Compra $x) => ['proveedor_id' => (int) $x->getAttribute('proveedor_id'), 'proveedor_nombre' => $x->proveedor?->getAttribute('razon_social'), 'compras' => (int) $x->getAttribute('compras'), 'total' => DecimalApi::dinero($x->getAttribute('total'))])->all();
        $pagina = (clone $base)->with(['proveedor:id,razon_social', 'sucursal:id,nombre', 'usuario:id,nombre,apellido'])->withCount('detalles')->withSum('detalles as subtotal', 'subtotal')->withSum('detalles as descuento', 'descuento')->withSum('detalles as impuestos', 'impuesto')->orderByDesc('fecha')->orderByDesc('id')->paginate($f->filas, ['*'], 'page', max(1, $f->pagina));
        $detalle = [];
        foreach ($pagina as $compra) {
            $detalle[] = ['id' => $compra->id, 'folio' => $compra->getAttribute('folio'), 'fecha' => $compra->getAttribute('fecha'), 'proveedor_nombre' => $compra->proveedor?->getAttribute('razon_social'), 'sucursal_nombre' => $compra->sucursal?->getAttribute('nombre'), 'usuario_nombre' => $compra->usuario?->getAttribute('nombre'), 'lineas' => (int) $compra->getAttribute('detalles_count'), 'subtotal' => DecimalApi::dinero($compra->getAttribute('subtotal') ?? 0), 'descuento' => DecimalApi::dinero($compra->getAttribute('descuento') ?? 0), 'impuestos' => DecimalApi::dinero($compra->getAttribute('impuestos') ?? 0), 'total' => DecimalApi::dinero($compra->getAttribute('total'))];
        }

        return ['data' => ['detalle' => $detalle, 'totales' => ['compras' => (int) $totales?->getAttribute('compras'), 'total' => DecimalApi::dinero($totales?->getAttribute('total') ?? 0)], 'por_proveedor' => $grupos], 'meta' => ['page' => $pagina->currentPage(), 'rows' => $pagina->perPage(), 'total' => $pagina->total(), 'filtros_aplicados' => (object) array_filter(['sucursal_id' => $f->sucursalId, 'desde' => $f->desde, 'hasta' => $f->hasta, 'proveedor' => $f->proveedorId, 'usuario' => $f->usuarioId], fn ($x) => $x !== null), 'permisos' => ['exportar' => false]]];
    }
}
