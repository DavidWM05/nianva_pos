<?php

declare(strict_types=1);

namespace App\Modules\Tpv\Http\Controllers;

use App\Aplicacion\Caja\ActualizarCorte;
use App\Aplicacion\Caja\HistorialCortes;
use App\Aplicacion\Reportes\ExportarReporteCsv;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Support\Listado;
use App\Modules\Tpv\Http\Requests\ConciliarCorteRequest;
use App\Modules\Tpv\Http\Requests\RevisarCorteRequest;
use App\Modules\Tpv\Http\Resources\CorteCajaResource;
use App\Modules\Tpv\Http\Resources\CorteMetodoResource;
use App\Modules\Tpv\Models\CajaSesion;
use App\Modules\Tpv\Support\EsperadoDeCaja;
use Dedoc\Scramble\Attributes\QueryParameter;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

final class CorteCajaController
{
    #[QueryParameter('filtro_fecha_operativa_desde', type: 'string', format: 'date')]
    #[QueryParameter('filtro_fecha_operativa_hasta', type: 'string', format: 'date')]
    #[QueryParameter('filtro_sucursal_id', type: 'integer')]
    #[QueryParameter('filtro_terminal_id', type: 'integer')]
    #[QueryParameter('filtro_usuario_id', type: 'integer')]
    #[QueryParameter('filtro_estado', type: 'string')]
    #[QueryParameter('filtro_con_diferencia', type: 'boolean')]
    #[QueryParameter('filtro_por_conciliar', type: 'boolean')]
    public function index(Request $request, HistorialCortes $historial): AnonymousResourceCollection
    {
        $listado = $this->listado($request, $historial);

        return CorteCajaResource::collection($listado['items'])->additional(['meta' => $listado['meta']]);
    }

    public function csv(Request $request, HistorialCortes $historial, ExportarReporteCsv $exportar): BinaryFileResponse
    {
        $request->query->set('rows', '100');
        $request->query->set('page', '1');
        $listado = $this->listado($request, $historial);
        $total = $listado['meta']['total'];
        $exportar->exigirLimite($total);
        $items = $listado['items'];
        for ($pagina = 2; $pagina <= (int) ceil($total / 100); $pagina++) {
            $request->query->set('page', (string) $pagina);
            array_push($items, ...$this->listado($request, $historial)['items']);
        }
        $columnas = ['folio', 'terminal', 'cajero', 'fecha_apertura', 'fecha_cierre', 'monto_cierre', 'por_conciliar'];
        if (EsperadoDeCaja::visible($request)) {
            array_push($columnas, 'total_teorico', 'total_ventas_sistema', 'diferencia');
        }

        return $exportar->ejecutar('cortes', [
            'data' => ['detalle' => CorteCajaResource::collection($items)->resolve($request)], 'meta' => ['total' => $total],
        ], $columnas, ['monto_cierre', 'total_teorico', 'total_ventas_sistema', 'diferencia'], []);
    }

    public function show(Request $request, CajaSesion $corte, HistorialCortes $historial): CorteCajaResource
    {
        return new CorteCajaResource($historial->detalle($this->usuario($request), $corte, EsperadoDeCaja::visible($request)));
    }

    public function conciliar(ConciliarCorteRequest $request, CajaSesion $corte, ActualizarCorte $actualizar): CorteMetodoResource
    {
        return new CorteMetodoResource($actualizar->conciliar($corte, $this->usuario($request), $request->toDto()));
    }

    public function revisar(RevisarCorteRequest $request, CajaSesion $corte, ActualizarCorte $actualizar): CorteCajaResource
    {
        $usuario = $this->usuario($request);
        $actualizada = $actualizar->revisar($corte, $usuario, $request->toDto());

        return new CorteCajaResource($actualizada->load(['terminal', 'usuario', 'cierreMetodos.metodoPago']));
    }

    /** @return array{items: array<int, mixed>, meta: array{total: int, page: int, rows: int, filtros_aplicados: object, permisos: array<string, mixed>}} */
    private function listado(Request $request, HistorialCortes $historial): array
    {
        $usuario = $this->usuario($request);
        $consulta = $historial->consulta($usuario, $request->filled('filtro_sucursal_id') ? $request->integer('filtro_sucursal_id') : null);

        $alcances = [
            'por_conciliar' => ['aplicar' => fn (Builder $q) => $q->where('estado', 'cerrada')->whereHas(
                'cierreMetodos', fn (Builder $metodos) => $metodos->whereNull('monto_conciliado')->whereHas(
                    'metodoPago', fn (Builder $metodo) => $metodo->where('tipo', '!=', 'efectivo'),
                ),
            )],
        ];
        if (EsperadoDeCaja::visible($request)) {
            $alcances['con_diferencia'] = ['aplicar' => fn (Builder $q) => $q->where('diferencia', '!=', '0.00')];
        }

        return Listado::aplicar($request, $consulta, [
            'campos_ordenables' => ['fecha_apertura', 'fecha_operativa', 'folio'],
            'orden_por_defecto' => 'fecha_apertura',
            'direccion_por_defecto' => 'desc',
            'filtros' => ['fecha_operativa' => ['operador' => 'rango_fechas'], 'terminal_id' => '=', 'usuario_id' => '=', 'estado' => '='],
            'alcances' => $alcances,
            'busqueda' => ['folio'],
        ], ['conciliar' => $usuario->tienePermiso('caja.conciliar'), 'ver_esperado' => EsperadoDeCaja::visible($request)]);
    }

    private function usuario(Request $request): Usuario
    {
        $usuario = $request->user();
        abort_unless($usuario instanceof Usuario, 401);

        return $usuario;
    }
}
