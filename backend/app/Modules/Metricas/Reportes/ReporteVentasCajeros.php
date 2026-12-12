<?php

declare(strict_types=1);

namespace App\Modules\Metricas\Reportes;

use App\Modules\Metricas\Services\VentasComerciales;
use App\Modules\Metricas\Valores\ContextoMetricas;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Support\DecimalApi;
use App\Modules\Tpv\Dtos\ConsultarVentasCajerosDto;
use Illuminate\Support\Facades\DB;

final class ReporteVentasCajeros
{
    public function __construct(private VentasComerciales $ventas) {}

    /** @return array{data: array<string, mixed>, meta: array{page: int, rows: int, total: int, filtros_aplicados: object, permisos: array{exportar: bool}}} */
    public function consultar(ContextoMetricas $c, ConsultarVentasCajerosDto $f): array
    {
        $v = $this->ventas->ventas($c)->selectRaw('usuario_id, count(*) as compras, coalesce(sum(total),0) as total')->groupBy('usuario_id')->toBase();
        $d = $this->ventas->devoluciones($c)->selectRaw("usuario_id, sum(case when tipo='devolucion' then 1 else 0 end) as devoluciones, coalesce(sum(case when tipo='devolucion' then monto_devolucion else 0 end),0) as devuelto, coalesce(sum(case when tipo='cambio' then monto_cambio - monto_devolucion else 0 end),0) as cambio")->groupBy('usuario_id')->toBase();
        $query = DB::query()->fromSub($v, 'v')->leftJoinSub($d, 'd', 'd.usuario_id', '=', 'v.usuario_id')
            ->selectRaw('v.usuario_id, v.compras, v.total, v.total / v.compras as ticket_promedio, coalesce(d.devoluciones,0) as devoluciones, coalesce(d.devuelto,0) as importe_devoluciones, v.total - coalesce(d.devuelto,0) + coalesce(d.cambio,0) as neto')
            ->orderByDesc('v.total')->orderBy('v.usuario_id');
        $total = DB::query()->fromSub(clone $v, 'v')->count();
        $filas = $query->paginate($f->filas, ['*'], 'page', max(1, $f->pagina));
        $nombres = Usuario::sinTenant()->whereIn('id', collect($filas->items())->pluck('usuario_id'))->pluck('nombre', 'id');
        $detalle = array_map(fn ($x) => ['usuario_id' => (int) $x->usuario_id, 'usuario_nombre' => $nombres->get($x->usuario_id), 'compras' => (int) $x->compras, 'total' => DecimalApi::dinero($x->total), 'ticket_promedio' => DecimalApi::dinero($x->ticket_promedio), 'devoluciones' => (int) $x->devoluciones, 'importe_devoluciones' => DecimalApi::dinero($x->importe_devoluciones), 'neto' => DecimalApi::dinero($x->neto)], $filas->items());

        return ['data' => ['detalle' => $detalle], 'meta' => ['page' => $filas->currentPage(), 'rows' => $filas->perPage(), 'total' => $total, 'filtros_aplicados' => (object) array_filter(['sucursal_id' => $c->sucursalId, 'desde' => $c->periodo->desde, 'hasta' => $c->periodo->hasta], fn ($x) => $x !== null), 'permisos' => ['exportar' => false]]];
    }
}
