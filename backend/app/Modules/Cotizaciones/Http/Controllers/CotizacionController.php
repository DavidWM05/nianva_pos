<?php

namespace App\Modules\Cotizaciones\Http\Controllers;

use App\Aplicacion\Cotizaciones\ActualizarCotizacion;
use App\Aplicacion\Cotizaciones\AnularCotizacion;
use App\Aplicacion\Cotizaciones\ConvertirCotizacion;
use App\Aplicacion\Cotizaciones\CrearCotizacion;
use App\Aplicacion\Sesion\TerminalDeSesion;
use App\Http\Controllers\Controller;
use App\Modules\Cotizaciones\Http\Requests\ActualizarCotizacionRequest;
use App\Modules\Cotizaciones\Http\Requests\ConvertirCotizacionRequest;
use App\Modules\Cotizaciones\Http\Requests\CrearCotizacionRequest;
use App\Modules\Cotizaciones\Http\Resources\CotizacionResource;
use App\Modules\Cotizaciones\Models\Cotizacion;
use App\Modules\Nucleo\Support\Listado;
use Dedoc\Scramble\Attributes\QueryParameter;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;

/**
 * CRUD de cotizaciones/presupuestos.
 *
 * store()/actualizar() nunca calculan precios — se reciben del frontend
 * (que los obtuvo via GET /api/producto-variantes/{id}/precio o similares).
 * La conversión se orquesta en la Action ConvertirCotizacion.
 */
class CotizacionController extends Controller
{
    private const CAMPOS_ORDENABLES = ['id', 'total', 'created_at', 'fecha_vencimiento'];

    #[QueryParameter('page', type: 'integer', description: 'Pagina solicitada.')]
    #[QueryParameter('rows', type: 'integer', description: 'Filas por pagina (1 a 100).')]
    #[QueryParameter('q', type: 'string', description: 'Busca por numero de cotizacion o nombre del cliente.')]
    #[QueryParameter('sort_field', type: 'string', description: 'Campo de orden: id, total, created_at o fecha_vencimiento.')]
    #[QueryParameter('sort_order', type: 'string', description: 'Direccion del orden: asc o desc.')]
    #[QueryParameter('filtro_estado', type: 'string', description: 'Estado: pendiente, convertida, vencida o anulada; vacio para todos.')]
    #[QueryParameter('filtro_cliente_id', type: 'string', description: 'Ulid del cliente.')]
    #[QueryParameter('filtro_numero_cotizacion', type: 'string', description: 'Numero de cotizacion.')]
    #[QueryParameter('filtro_cliente', type: 'string', description: 'Nombre del cliente.')]
    #[QueryParameter('filtro_vencidas', type: 'boolean', description: 'Solo cotizaciones vencidas por estado o fecha.')]
    #[QueryParameter('desde', type: 'string', format: 'date', description: 'Fecha de creacion desde.')]
    #[QueryParameter('hasta', type: 'string', format: 'date', description: 'Fecha de creacion hasta.')]
    public function index(Request $request)
    {
        $hoy = now()->toDateString();

        $listado = Listado::aplicar(
            $request,
            Cotizacion::query()->with(['cliente:id,ulid,nombre']),
            [
                'campos_ordenables' => self::CAMPOS_ORDENABLES,
                'orden_por_defecto' => 'id',
                'direccion_por_defecto' => 'desc',
                'filtros' => [
                    // DAT-08: el filtro recibe el ulid publicado del cliente.
                    // Correccion (UI19-H6c2a): Listado valida el ulid y aplica el whereHas.
                    'cliente_id' => [
                        'operador' => 'relacion',
                        'tabla' => 'clientes',
                        'relacion' => 'cliente',
                        'columna' => 'ulid',
                        'columna_validacion' => 'ulid',
                    ],
                    'numero_cotizacion' => 'like',
                    'cliente' => [
                        'operador' => 'like',
                        'columnas' => [],
                        'relaciones' => [['relacion' => 'cliente', 'columna' => 'nombre']],
                    ],
                    'estado' => '=',
                    'created_at' => ['operador' => 'rango_fechas', 'desde' => 'desde', 'hasta' => 'hasta'],
                ],
                'busqueda' => [
                    'numero_cotizacion',
                    ['relacion' => 'cliente', 'columna' => 'nombre'],
                ],
                'alcances' => [
                    'vencidas' => [
                        'parametro' => 'filtro_vencidas',
                        'aplicar' => function (Builder $consulta) use ($hoy): void {
                            $consulta->where(function (Builder $subconsulta) use ($hoy): void {
                                $subconsulta->where('estado', 'vencida')
                                    ->orWhere(fn (Builder $pendiente) => $pendiente
                                        ->where('estado', 'pendiente')
                                        ->whereDate('fecha_vencimiento', '<', $hoy));
                            });
                        },
                    ],
                ],
            ],
            $this->permisosDe($request, 'cotizaciones', ['ver', 'crear', 'editar', 'eliminar', 'convertir', 'precio_manual']),
        );

        return CotizacionResource::collection($listado['items'])->additional(['meta' => $listado['meta']]);
    }

    public function store(CrearCotizacionRequest $request, CrearCotizacion $action)
    {
        $usuario = $request->user();

        if ($usuario === null) {
            abort(401);
        }

        $dto = $request->toDto();

        $cotizacion = $action->ejecutar($dto, $usuario);

        return (new CotizacionResource($cotizacion))->response()->setStatusCode(201);
    }

    public function show(Request $request, Cotizacion $cotizacion)
    {
        $cotizacion->load(['cliente', 'usuario', 'detalles.variante.producto']);

        return response()->json([
            'data' => new CotizacionResource($cotizacion),
            'meta' => [
                'permisos' => $this->permisosDe(
                    $request,
                    'cotizaciones',
                    ['ver', 'crear', 'editar', 'eliminar', 'convertir', 'precio_manual'],
                ),
            ],
        ]);
    }

    /**
     * DAT-08: las rutas de la cotización la resuelven por ulid (binding); las Actions siguen
     * recibiendo el id interno y bloqueando por él.
     */
    public function update(ActualizarCotizacionRequest $request, Cotizacion $cotizacion, ActualizarCotizacion $action)
    {
        $dto = $request->toDto();

        $cotizacion = $action->ejecutar($dto, (int) $cotizacion->getKey());

        return new CotizacionResource($cotizacion);
    }

    public function destroy(Cotizacion $cotizacion, AnularCotizacion $action)
    {
        $action->ejecutar((int) $cotizacion->getKey());

        return response()->json(['message' => 'Cotización anulada correctamente.']);
    }

    public function convertir(ConvertirCotizacionRequest $request, Cotizacion $cotizacion, ConvertirCotizacion $action, TerminalDeSesion $terminalDeSesion)
    {
        $usuario = $request->user();

        if ($usuario === null) {
            abort(401);
        }

        $venta = $action->ejecutar($request->toDto(), (int) $cotizacion->getKey(), $usuario, $terminalDeSesion->actual($usuario, $request->hasSession() ? $request->session() : null));

        return response()->json([
            'message' => 'Cotización convertida a venta correctamente.',
            // DAT-08: la venta creada se publica por su ulid.
            'venta_id' => (string) $venta->getAttribute('ulid'),
        ]);
    }

    /**
     * Un booleano por acción: el OpenAPI lo documenta como objeto, no como lista.
     *
     * @param  list<string>  $acciones
     * @return array<string, bool>
     */
    private function permisosDe(Request $request, string $modulo, array $acciones): array
    {
        $usuario = $request->user();
        $resultado = [];
        foreach ($acciones as $accion) {
            $resultado[$accion] = $usuario->tienePermiso("{$modulo}.{$accion}");
        }

        return $resultado;
    }
}
