<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Metricas;

use App\Modules\Inventario\Dtos\ConsultarInventarioSinMovimientoDto;
use App\Modules\Inventario\Models\InventarioStock;
use App\Modules\Inventario\Models\Kardex;
use App\Modules\Inventario\Models\Producto;
use App\Modules\Inventario\Models\ProductoVariante;
use App\Modules\Metricas\Valores\ContextoMetricas;
use App\Modules\Nucleo\Support\DecimalApi;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Builder;

final class ReporteInventarioSinMovimiento
{
    /** @return array{data: array{detalle: list<array<string, mixed>>, totales: array<string, mixed>}, meta: array{page: int, rows: int, total: int, filtros_aplicados: object, permisos: array{exportar: bool}}} */
    public function consultar(ContextoMetricas $contexto, ConsultarInventarioSinMovimientoDto $filtros): array
    {
        $limite = now()->subDays($filtros->dias);
        $ultimos = Kardex::query()
            ->selectRaw('variante_id, sucursal_id, max(fecha) as ultimo_movimiento')
            ->groupBy('variante_id', 'sucursal_id');
        $base = InventarioStock::query()->from('inventario_stock')
            ->join('producto_variantes as v', 'v.id', '=', 'inventario_stock.variante_id')
            ->join('productos as p', 'p.id', '=', 'v.producto_id')
            ->leftJoin('unidades_medida as u', 'u.id', '=', 'v.unidad_medida_id')
            ->leftJoin('unidades_medida as pz', function ($join): void {
                $join->whereNull('pz.tenant_id')->where('pz.abreviatura', 'pz');
            })
            ->leftJoinSub($ultimos, 'ultimos', fn ($join) => $join->on('ultimos.variante_id', '=', 'inventario_stock.variante_id')->on('ultimos.sucursal_id', '=', 'inventario_stock.sucursal_id'))
            ->where('p.tipo', 'inventariable')
            ->where('inventario_stock.stock_actual', '>', 0)
            ->when($filtros->sucursalId !== null, fn (Builder $q) => $q->where('inventario_stock.sucursal_id', $filtros->sucursalId))
            ->when($filtros->categoriaId !== null, fn (Builder $q) => $q->where('p.categoria_id', $filtros->categoriaId))
            ->when($filtros->texto !== null, fn (Builder $q) => $q->where(function (Builder $sub) use ($filtros): void {
                $sub->where('p.nombre', 'like', '%'.$filtros->texto.'%')->orWhere('v.codigo_barras', 'like', '%'.$filtros->texto.'%');
            }))
            ->where(fn (Builder $q) => $q->whereNull('ultimos.ultimo_movimiento')->orWhere('ultimos.ultimo_movimiento', '<', $limite));

        $total = (clone $base)->count();
        $pagina = (clone $base)
            ->selectRaw('inventario_stock.*, ultimos.ultimo_movimiento, inventario_stock.stock_actual * inventario_stock.costo_promedio as valor_calculado, coalesce(u.nombre, pz.nombre, \'Pieza\') as unidad_nombre')
            ->with(['variante.producto.categoria', 'variante.valoresAtributo.valor.atributo'])
            ->orderByRaw('ultimos.ultimo_movimiento is not null')
            ->orderBy('ultimos.ultimo_movimiento')
            ->orderBy('inventario_stock.id')
            ->paginate($filtros->filas, ['*'], 'page', max(1, $filtros->pagina));

        $detalle = [];
        foreach ($pagina as $stock) {
            $variante = $stock->getRelation('variante');
            if (! $variante instanceof ProductoVariante) {
                continue;
            }
            $producto = $variante->getRelation('producto');
            $ultimo = $stock->getAttribute('ultimo_movimiento');
            $detalle[] = [
                'producto' => $producto instanceof Producto ? $producto->getAttribute('nombre') : null,
                'variante' => $variante->nombreDeAtributos(),
                'sku' => $variante->getAttribute('codigo_barras'),
                'sucursal_id' => (int) $stock->getAttribute('sucursal_id'),
                'unidad' => (string) $stock->getAttribute('unidad_nombre'),
                'existencia' => DecimalApi::cantidad($stock->getAttribute('stock_actual')),
                'valor' => DecimalApi::dinero($stock->getAttribute('valor_calculado')),
                'ultimo_movimiento' => $ultimo === null ? null : substr((string) $ultimo, 0, 10),
                'dias_sin_movimiento' => $ultimo === null ? null : (int) Carbon::parse($ultimo)->diffInDays(now()),
            ];
        }

        return [
            'data' => ['detalle' => $detalle, 'totales' => ['variantes' => $total]],
            'meta' => [
                'page' => $pagina->currentPage(), 'rows' => $pagina->perPage(), 'total' => $pagina->total(),
                'filtros_aplicados' => (object) array_filter([
                    'sucursal_id' => $filtros->sucursalId, 'categoria' => $filtros->categoriaId,
                    'q' => $filtros->texto, 'dias' => $filtros->dias,
                ], fn ($v) => $v !== null),
                'permisos' => ['exportar' => false],
            ],
        ];
    }
}
