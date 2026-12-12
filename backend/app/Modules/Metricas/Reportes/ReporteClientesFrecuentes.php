<?php

declare(strict_types=1);

namespace App\Modules\Metricas\Reportes;

use App\Modules\Metricas\Dtos\ConsultarClientesFrecuentesDto;
use App\Modules\Metricas\Services\VentasComerciales;
use App\Modules\Metricas\Valores\ContextoMetricas;
use App\Modules\Nucleo\Support\DecimalApi;
use Carbon\Carbon;

final class ReporteClientesFrecuentes
{
    public function __construct(private VentasComerciales $ventas) {}

    /** @param list<int> $clientesSistema
     *  @return array{data: array<string, mixed>, meta: array{page: int, rows: int, total: int, filtros_aplicados: object, permisos: array{exportar: bool}}} */
    public function consultar(ContextoMetricas $c, ConsultarClientesFrecuentesDto $f, array $clientesSistema): array
    {
        $q = $this->ventas->ventas($c)->whereNotNull('cliente_id')->when($clientesSistema !== [], fn ($x) => $x->whereNotIn('cliente_id', $clientesSistema));
        $pagina = (clone $q)->selectRaw('cliente_id, count(*) as compras, coalesce(sum(total),0) as total, max(fecha) as ultima')->groupBy('cliente_id')->havingRaw('count(*) >= ?', [$f->minimoCompras])->orderByDesc('total')->paginate($f->filas, ['*'], 'page', max(1, $f->pagina));
        $detalle = array_map(fn ($x) => ['cliente_id' => (int) $x->getAttribute('cliente_id'), 'cliente_nombre' => null, 'compras' => (int) $x->getAttribute('compras'), 'total' => DecimalApi::dinero($x->getAttribute('total')), 'ticket_promedio' => DecimalApi::dinero($x->getAttribute('total') / $x->getAttribute('compras')), 'ultima_compra' => (string) $x->getAttribute('ultima'), 'dias_desde_ultima' => (int) Carbon::parse($x->getAttribute('ultima'))->diffInDays(now())], $pagina->items());

        return ['data' => ['detalle' => $detalle], 'meta' => ['page' => $pagina->currentPage(), 'rows' => $pagina->perPage(), 'total' => $pagina->total(), 'filtros_aplicados' => (object) ['sucursal_id' => $c->sucursalId, 'desde' => $c->periodo->desde, 'hasta' => $c->periodo->hasta, 'minimo_compras' => $f->minimoCompras], 'permisos' => ['exportar' => false]]];
    }
}
