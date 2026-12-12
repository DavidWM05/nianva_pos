<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Metricas;

use App\Modules\Inventario\Dtos\ConsultarKardexGeneralDto;
use App\Modules\Inventario\Models\Kardex;
use App\Modules\Inventario\Models\Producto;
use App\Modules\Inventario\Models\ProductoVariante;
use App\Modules\Metricas\Valores\ContextoMetricas;
use App\Modules\Nucleo\Support\DecimalApi;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;

final class ReporteKardexGeneral
{
    /** @return array{data: array{detalle: list<array<string, mixed>>}, meta: array{page: int, rows: int, total: int, filtros_aplicados: object, permisos: array{exportar: bool}}} */
    public function consultar(ContextoMetricas $contexto, ConsultarKardexGeneralDto $f): array
    {
        $base = Kardex::query()->where('fecha', '>=', $contexto->periodo->inicioUtc)->where('fecha', '<', $contexto->periodo->finUtcExclusivo)
            ->whereHas('variante', fn (Builder $v) => $v->whereHas('producto', fn (Builder $p) => $p->where('tipo', 'inventariable')))
            ->when($f->sucursalId !== null, fn (Builder $q) => $q->where('sucursal_id', $f->sucursalId))
            ->when($f->tipo !== null, fn (Builder $q) => $q->where('tipo', $f->tipo))
            ->when($f->varianteId !== null, fn (Builder $q) => $q->where('variante_id', $f->varianteId))
            ->when($f->usuarioId !== null, fn (Builder $q) => $q->where('usuario_id', $f->usuarioId))
            ->when($f->texto !== null, fn (Builder $q) => $q->where(fn (Builder $s) => $s->where('motivo_detalle', 'like', '%'.$f->texto.'%')->orWhereHas('variante', fn (Builder $v) => $v->where('codigo_barras', 'like', '%'.$f->texto.'%')->orWhereHas('producto', fn (Builder $p) => $p->where('nombre', 'like', '%'.$f->texto.'%')))));
        $pagina = (clone $base)->with(['sucursal:id,nombre', 'usuario:id,nombre,apellido', 'lote:id,codigo', 'variante.producto', 'variante.valoresAtributo.valor.atributo'])
            ->orderByDesc('fecha')->orderByDesc('id')->paginate($f->filas, ['*'], 'page', max(1, $f->pagina));
        $folios = $this->foliosDePagina($pagina);
        $detalle = [];
        foreach ($pagina as $m) {
            $v = $m->getRelation('variante');
            $p = $v instanceof ProductoVariante ? $v->getRelation('producto') : null;
            $detalle[] = [
                'id' => $m->getAttribute('id'), 'fecha' => $m->getAttribute('fecha'), 'tipo' => $m->getAttribute('tipo'), 'cantidad' => ($m->getAttribute('tipo') === 'salida' ? '-' : '').DecimalApi::cantidad($m->getAttribute('cantidad')), 'motivo' => $m->getAttribute('motivo'), 'costo' => $v instanceof ProductoVariante ? DecimalApi::dinero($v->getAttribute('costo') ?? 0) : null,
                'motivo_detalle' => $m->getAttribute('motivo_detalle'), 'stock_antes' => DecimalApi::cantidad($m->getAttribute('stock_antes')), 'stock_despues' => DecimalApi::cantidad($m->getAttribute('stock_despues')),
                'sucursal_nombre' => $m->getRelation('sucursal')?->getAttribute('nombre'), 'producto' => $p instanceof Producto ? $p->getAttribute('nombre') : null,
                'variante' => $v instanceof ProductoVariante ? $v->nombreDeAtributos() : null, 'sku' => $v instanceof ProductoVariante ? $v->getAttribute('codigo_barras') : null,
                'documento_tipo' => $this->tipoDocumento($m->getAttribute('referencia_tabla')), 'documento_folio' => $folios[$m->getAttribute('referencia_tabla').':'.$m->getAttribute('referencia_id')] ?? null, 'lote_codigo' => $m->getRelation('lote')?->getAttribute('codigo'),
                'usuario_nombre' => $m->getRelation('usuario')?->getAttribute('nombre'),
            ];
        }

        return ['data' => ['detalle' => $detalle], 'meta' => ['page' => $pagina->currentPage(), 'rows' => $pagina->perPage(), 'total' => $pagina->total(), 'filtros_aplicados' => (object) array_filter(['sucursal_id' => $f->sucursalId, 'desde' => $f->desde, 'hasta' => $f->hasta, 'tipo' => $f->tipo, 'variante' => $f->varianteId, 'usuario' => $f->usuarioId, 'q' => $f->texto], fn ($x) => $x !== null), 'permisos' => ['exportar' => false]]];
    }

    /** @param iterable<int, Kardex> $pagina
     *  @return array<string, string> */
    private function foliosDePagina(iterable $pagina): array
    {
        $idsPorTabla = [];
        foreach ($pagina as $m) {
            $tabla = $m->getAttribute('referencia_tabla');
            $id = $m->getAttribute('referencia_id');
            if ($tabla !== null && $id !== null && in_array($tabla, ['ventas', 'compras', 'devoluciones', 'apartados'], true)) {
                $idsPorTabla[$tabla][] = (int) $id;
            }
        }
        $folios = [];
        foreach ($idsPorTabla as $tabla => $ids) {
            foreach (DB::table($tabla)->whereIn('id', array_values(array_unique($ids)))->pluck('folio', 'id') as $id => $folio) {
                $folios[$tabla.':'.$id] = (string) $folio;
            }
        }

        return $folios;
    }

    private function tipoDocumento(?string $tabla): ?string
    {
        return match ($tabla) {
            'ventas' => 'Venta', 'compras' => 'Compra', 'devoluciones' => 'Devolucion', 'apartados' => 'Apartado', default => null
        };
    }
}
