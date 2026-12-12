<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Metricas;

use App\Modules\Inventario\Dtos\ConsultarReordenDto;
use App\Modules\Inventario\Models\CompraDetalle;
use App\Modules\Inventario\Models\InventarioStock;
use App\Modules\Inventario\Models\ProductoVariante;
use App\Modules\Metricas\Valores\ContextoMetricas;
use App\Modules\Nucleo\Support\DecimalApi;
use Illuminate\Database\Eloquent\Builder;

final class ReporteReorden
{
    /** @return array{data: array{detalle: list<array<string, mixed>>, totales: array<string, mixed>}, meta: array{page: int, rows: int, total: int, filtros_aplicados: object, permisos: array{exportar: bool}}} */
    public function consultar(ContextoMetricas $contexto, ConsultarReordenDto $filtros): array
    {
        $base = $this->consulta($filtros);
        $total = (clone $base)->count();
        $pagina = (clone $base)
            ->selectRaw("inventario_stock.*, p.nombre as producto, v.codigo_barras as sku, coalesce(u.nombre, pz.nombre, 'Pieza') as unidad_nombre, (inventario_stock.stock_minimo - inventario_stock.stock_actual) as faltante, pr.razon_social as ultimo_proveedor")
            ->with(['variante.producto', 'variante.valoresAtributo.valor.atributo'])
            ->orderByRaw('inventario_stock.stock_minimo - inventario_stock.stock_actual desc')
            ->orderBy('inventario_stock.id')
            ->paginate($filtros->filas, ['*'], 'page', max(1, $filtros->pagina));

        $detalle = [];
        foreach ($pagina as $stock) {
            $variante = $stock->getRelation('variante');
            if (! $variante instanceof ProductoVariante) {
                continue;
            }
            $detalle[] = [
                'producto' => (string) $stock->getAttribute('producto'),
                'variante' => $variante->nombreDeAtributos(),
                'sku' => $stock->getAttribute('sku'),
                'unidad' => (string) $stock->getAttribute('unidad_nombre'),
                'sucursal_id' => (int) $stock->getAttribute('sucursal_id'),
                'existencia' => DecimalApi::cantidad($stock->getAttribute('stock_actual')),
                'minimo' => DecimalApi::cantidad($stock->getAttribute('stock_minimo')),
                'sugerido' => DecimalApi::cantidad($stock->getAttribute('faltante')),
                'ultimo_costo' => $stock->getAttribute('ultimo_costo') === null ? null : DecimalApi::dinero($stock->getAttribute('ultimo_costo')),
                'ultimo_proveedor' => $stock->getAttribute('ultimo_proveedor'),
            ];
        }

        return ['data' => ['detalle' => $detalle, 'totales' => ['variantes' => $total]], 'meta' => [
            'page' => $pagina->currentPage(), 'rows' => $pagina->perPage(), 'total' => $pagina->total(),
            'filtros_aplicados' => (object) array_filter(['sucursal_id' => $filtros->sucursalId, 'categoria' => $filtros->categoriaId, 'proveedor' => $filtros->proveedorId, 'q' => $filtros->texto], fn ($v) => $v !== null),
            'permisos' => ['exportar' => false],
        ]];
    }

    /** @return Builder<InventarioStock> */
    public function consulta(ConsultarReordenDto $filtros): Builder
    {
        $ultima = CompraDetalle::query()->selectRaw('variante_id, max(compra_id) as compra_id')->groupBy('variante_id');

        return InventarioStock::query()
            ->join('producto_variantes as v', 'v.id', '=', 'inventario_stock.variante_id')
            ->join('productos as p', 'p.id', '=', 'v.producto_id')
            ->leftJoin('unidades_medida as u', 'u.id', '=', 'v.unidad_medida_id')
            ->leftJoin('unidades_medida as pz', function ($join): void {
                $join->whereNull('pz.tenant_id')->where('pz.abreviatura', 'pz');
            })
            ->leftJoinSub($ultima, 'uc', fn ($join) => $join->on('uc.variante_id', '=', 'inventario_stock.variante_id'))
            ->leftJoin('compras as co', 'co.id', '=', 'uc.compra_id')
            ->leftJoin('proveedores as pr', 'pr.id', '=', 'co.proveedor_id')
            ->where('p.tipo', 'inventariable')
            ->where('inventario_stock.stock_minimo', '>', 0)
            ->whereColumn('inventario_stock.stock_actual', '<=', 'inventario_stock.stock_minimo')
            ->when($filtros->sucursalId !== null, fn (Builder $q) => $q->where('inventario_stock.sucursal_id', $filtros->sucursalId))
            ->when($filtros->categoriaId !== null, fn (Builder $q) => $q->where('p.categoria_id', $filtros->categoriaId))
            ->when($filtros->proveedorId !== null, fn (Builder $q) => $q->where('pr.id', $filtros->proveedorId))
            ->when($filtros->texto !== null, fn (Builder $q) => $q->where(fn (Builder $s) => $s->where('p.nombre', 'like', '%'.$filtros->texto.'%')->orWhere('v.codigo_barras', 'like', '%'.$filtros->texto.'%')));
    }
}
