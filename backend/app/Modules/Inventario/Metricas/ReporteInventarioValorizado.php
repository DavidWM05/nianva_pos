<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Metricas;

use App\Modules\Inventario\Dtos\ConsultarInventarioValorizadoDto;
use App\Modules\Inventario\Models\Categoria;
use App\Modules\Inventario\Models\InventarioStock;
use App\Modules\Inventario\Models\Producto;
use App\Modules\Inventario\Models\ProductoVariante;
use App\Modules\Metricas\Valores\ContextoMetricas;
use App\Modules\Nucleo\Support\DecimalApi;
use Illuminate\Database\Eloquent\Builder;

final class ReporteInventarioValorizado
{
    /** @return array{data: array{detalle: list<array<string, mixed>>, totales: array<string, mixed>}, meta: array{page: int, rows: int, total: int, filtros_aplicados: object, permisos: array{exportar: bool}}} */
    public function consultar(ContextoMetricas $contexto, ConsultarInventarioValorizadoDto $filtros): array
    {
        $base = InventarioStock::query()
            ->join('producto_variantes as v', 'v.id', '=', 'inventario_stock.variante_id')
            ->join('productos as p', 'p.id', '=', 'v.producto_id')
            ->leftJoin('categorias as c', 'c.id', '=', 'p.categoria_id')
            ->leftJoin('unidades_medida as u', 'u.id', '=', 'v.unidad_medida_id')
            ->leftJoin('unidades_medida as pz', function ($join): void {
                $join->whereNull('pz.tenant_id')->where('pz.abreviatura', 'pz');
            })
            ->where('p.tipo', 'inventariable')
            ->where('inventario_stock.stock_actual', '!=', 0)
            ->when($filtros->sucursalId !== null, fn (Builder $q) => $q->where('sucursal_id', $filtros->sucursalId))
            ->when($filtros->categoriaId !== null, fn (Builder $q) => $q->where('p.categoria_id', $filtros->categoriaId))
            ->when($filtros->soloConValor, fn (Builder $q) => $q->where('costo_promedio', '!=', 0))
            ->when($filtros->texto !== null, fn (Builder $q) => $q->where(function (Builder $sub) use ($filtros): void {
                $sub->where('p.nombre', 'like', '%'.$filtros->texto.'%')->orWhere('v.codigo_barras', 'like', '%'.$filtros->texto.'%');
            }));

        $totales = (clone $base)
            ->selectRaw('count(*) as variantes, coalesce(sum(inventario_stock.stock_actual * inventario_stock.costo_promedio), 0) as valor')
            ->first();
        $existencias = (clone $base)
            ->selectRaw('coalesce(u.nombre, pz.nombre, \'Pieza\') as unidad, sum(inventario_stock.stock_actual) as existencia')
            ->groupByRaw('coalesce(u.nombre, pz.nombre, \'Pieza\')')
            ->orderByRaw('coalesce(u.nombre, pz.nombre, \'Pieza\')')
            ->get()
            ->map(fn ($fila) => ['unidad' => (string) $fila->getAttribute('unidad'), 'existencia' => DecimalApi::cantidad($fila->getAttribute('existencia'))])
            ->all();
        $pagina = (clone $base)
            ->selectRaw('inventario_stock.*, coalesce(u.nombre, pz.nombre, \'Pieza\') as unidad_nombre, inventario_stock.stock_actual * inventario_stock.costo_promedio as valor_calculado')
            ->with(['variante.producto.categoria', 'variante.valoresAtributo.valor.atributo'])
            ->orderByRaw('inventario_stock.stock_actual * inventario_stock.costo_promedio desc')
            ->orderBy('id')
            ->paginate($filtros->filas, ['*'], 'page', max(1, $filtros->pagina));

        $detalle = [];
        foreach ($pagina as $stock) {
            $variante = $stock->getRelation('variante');
            if (! $variante instanceof ProductoVariante) {
                continue;
            }
            $producto = $variante->getRelation('producto');
            $categoria = $producto instanceof Producto ? $producto->getRelation('categoria') : null;
            $detalle[] = [
                'producto' => $producto instanceof Producto ? $producto->getAttribute('nombre') : null,
                'variante' => $variante->nombreDeAtributos(),
                'sku' => $variante->getAttribute('codigo_barras'),
                'categoria' => $categoria instanceof Categoria ? $categoria->getAttribute('nombre') : null,
                'unidad' => (string) $stock->getAttribute('unidad_nombre'),
                'sucursal_id' => (int) $stock->getAttribute('sucursal_id'),
                'existencia' => DecimalApi::cantidad($stock->getAttribute('stock_actual')),
                'costo_promedio' => DecimalApi::dinero($stock->getAttribute('costo_promedio')),
                'valor' => DecimalApi::dinero($stock->getAttribute('valor_calculado')),
            ];
        }

        return [
            'data' => [
                'detalle' => $detalle,
                'totales' => [
                    'variantes' => (int) $totales?->getAttribute('variantes'),
                    'existencias' => $existencias,
                    'valor' => DecimalApi::dinero($totales?->getAttribute('valor') ?? 0),
                ],
            ],
            'meta' => [
                'page' => $pagina->currentPage(),
                'rows' => $pagina->perPage(),
                'total' => $pagina->total(),
                'filtros_aplicados' => (object) $this->filtros($filtros),
                'permisos' => ['exportar' => false],
            ],
        ];
    }

    /** @return array<string, mixed> */
    private function filtros(ConsultarInventarioValorizadoDto $filtros): array
    {
        $aplicados = [];
        if ($filtros->sucursalId !== null) {
            $aplicados['sucursal_id'] = $filtros->sucursalId;
        }
        if ($filtros->categoriaId !== null) {
            $aplicados['categoria'] = $filtros->categoriaId;
        }
        if ($filtros->texto !== null) {
            $aplicados['q'] = $filtros->texto;
        }
        if ($filtros->soloConValor) {
            $aplicados['solo_con_valor'] = true;
        }

        return $aplicados;
    }
}
