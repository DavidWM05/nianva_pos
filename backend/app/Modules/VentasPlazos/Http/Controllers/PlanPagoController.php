<?php

namespace App\Modules\VentasPlazos\Http\Controllers;

use App\Aplicacion\VentasPlazos\CrearPlanPago;
use App\Aplicacion\VentasPlazos\PagarCuota;
use App\Http\Controllers\Controller;
use App\Modules\Nucleo\Support\DecimalApi;
use App\Modules\Nucleo\Support\Listado;
use App\Modules\Tpv\Models\Venta;
use App\Modules\VentasPlazos\Http\Requests\CrearPlanPagoRequest;
use App\Modules\VentasPlazos\Http\Requests\PagarCuotaRequest;
use App\Modules\VentasPlazos\Http\Resources\PlanPagoResource;
use App\Modules\VentasPlazos\Models\PlanPagoCliente;
use Dedoc\Scramble\Attributes\QueryParameter;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;

class PlanPagoController extends Controller
{
    #[QueryParameter('page', type: 'integer', description: 'Pagina solicitada.')]
    #[QueryParameter('rows', type: 'integer', description: 'Filas por pagina (1 a 100).')]
    #[QueryParameter('q', type: 'string', description: 'Busca por concepto o nombre del cliente.')]
    #[QueryParameter('sort_field', type: 'string', description: 'Campo de orden: id, monto_total, fecha_inicio o created_at.')]
    #[QueryParameter('sort_order', type: 'string', description: 'Direccion del orden: asc o desc.')]
    #[QueryParameter('filtro_cliente_id', type: 'string', description: 'Ulid del cliente.')]
    #[QueryParameter('filtro_cliente', type: 'string', description: 'Nombre del cliente.')]
    #[QueryParameter('filtro_con_saldo', type: 'boolean', description: 'Solo planes con saldo pendiente.')]
    #[QueryParameter('filtro_cuotas_vencidas', type: 'boolean', description: 'Solo planes con cuotas pendientes vencidas.')]
    #[QueryParameter('filtro_fecha_inicio_desde', type: 'string', format: 'date', description: 'Fecha de inicio desde.')]
    #[QueryParameter('filtro_fecha_inicio_hasta', type: 'string', format: 'date', description: 'Fecha de inicio hasta.')]
    #[QueryParameter('filtro_periodicidad', type: 'string', description: 'Periodicidad del plan.')]
    public function index(Request $request)
    {
        $hoy = now()->toDateString();

        $listado = Listado::aplicar(
            $request,
            PlanPagoCliente::with(['cliente:id,ulid,nombre', 'venta:id,ulid,folio']),
            [
                'campos_ordenables' => ['id', 'monto_total', 'saldo_pendiente', 'fecha_inicio', 'created_at'],
                'orden_por_defecto' => 'id',
                'direccion_por_defecto' => 'desc',
                'filtros' => [
                    // DAT-08: el cliente se publica como ulid.
                    'cliente_id' => [
                        'operador' => 'relacion',
                        'tabla' => 'clientes',
                        'relacion' => 'cliente',
                        'columna' => 'ulid',
                        'columna_validacion' => 'ulid',
                    ],
                    'cliente' => [
                        'operador' => 'like',
                        'columnas' => [],
                        'relaciones' => [['relacion' => 'cliente', 'columna' => 'nombre']],
                    ],
                    'fecha_inicio' => ['operador' => 'rango_fechas'],
                    'periodicidad' => '=',
                ],
                'busqueda' => [
                    'concepto',
                    ['relacion' => 'cliente', 'columna' => 'nombre'],
                ],
                'alcances' => [
                    'con_saldo' => [
                        'parametro' => 'filtro_con_saldo',
                        'aplicar' => fn (Builder $consulta) => $consulta->where('saldo_pendiente', '>', 0),
                    ],
                    'cuotas_vencidas' => [
                        'parametro' => 'filtro_cuotas_vencidas',
                        'aplicar' => fn (Builder $consulta) => $consulta->whereHas(
                            'cuotas',
                            fn (Builder $cuota) => $cuota
                                ->where('estado', 'pendiente')
                                ->whereDate('fecha_vencimiento', '<', $hoy),
                        ),
                    ],
                ],
            ],
            ['crear' => $request->user()?->tienePermiso('ventas_plazos.crear') ?? false],
        );

        return PlanPagoResource::collection($listado['items'])->additional(['meta' => $listado['meta']]);
    }

    public function show(PlanPagoCliente $plan)
    {
        $plan->load(['cliente', 'cuotas', 'venta']);

        return new PlanPagoResource($plan);
    }

    public function crearPlan(CrearPlanPagoRequest $request, Venta $venta, CrearPlanPago $action)
    {
        $plan = $action->ejecutar($request->toDto(), $venta->id);

        return (new PlanPagoResource($plan->load('venta')))->response()->setStatusCode(201);
    }

    public function pagarCuota(PagarCuotaRequest $request, PlanPagoCliente $plan, PagarCuota $action)
    {
        $dto = $request->toDto();

        $cuota = $action->ejecutar($dto, $plan->id);
        // DAT-08: la cuota sale con los mismos campos que en PlanPagoResource (ulid como id), no como
        // modelo crudo con ids internos.
        $datos = [
            'id' => (string) $cuota->getAttribute('ulid'),
            'numero_cuota' => $cuota->numero_cuota,
            'monto' => DecimalApi::dinero($cuota->monto),
            'monto_capital' => DecimalApi::dinero($cuota->monto_capital),
            'monto_interes' => DecimalApi::dinero($cuota->monto_interes),
            'fecha_vencimiento' => $cuota->fecha_vencimiento,
            'fecha_pago' => $cuota->fecha_pago,
            /** @var 'pendiente'|'pagada'|'vencida' */
            'estado' => $cuota->estado,
        ];

        return response()->json(['data' => $datos]);
    }
}
