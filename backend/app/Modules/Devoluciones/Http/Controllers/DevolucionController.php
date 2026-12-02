<?php

namespace App\Modules\Devoluciones\Http\Controllers;

use App\Aplicacion\Devoluciones\RegistrarDevolucion;
use App\Aplicacion\Sesion\TerminalDeSesion;
use App\Http\Controllers\Controller;
use App\Modules\Devoluciones\Http\Requests\CrearDevolucionRequest;
use App\Modules\Devoluciones\Http\Resources\DevolucionResource;
use App\Modules\Devoluciones\Models\Devolucion;
use App\Modules\Nucleo\Http\Support\OperacionSupervisorHttp;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Support\DecimalApi;
use App\Modules\Nucleo\Support\Listado;
use App\Modules\Nucleo\Support\SucursalOperacion;
use Dedoc\Scramble\Attributes\HeaderParameter;
use Dedoc\Scramble\Attributes\QueryParameter;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;

/**
 * Como VentaController/ApartadoController: nunca calcula un precio ni
 * atrapa las excepciones de negocio (DevolucionSobreVentaSombraException,
 * DevolucionPagoNoCuadraException, y las que hereda de Tpv al crear la
 * venta sombra de un cambio, ej. CajaSesionNoAbiertaException) -- todo
 * eso vive en DevolucionService y se mapea a JSON 422 en bootstrap/app.php.
 *
 * Orquestacion: App\Aplicacion\Devoluciones\RegistrarDevolucion
 * (incluye la creacion de la Nota de Credito cuando aplica).
 */
class DevolucionController extends Controller
{
    private const CAMPOS_ORDENABLES = ['fecha', 'diferencia'];

    #[QueryParameter('page', type: 'integer', description: 'Pagina solicitada.')]
    #[QueryParameter('rows', type: 'integer', description: 'Filas por pagina (1 a 100).')]
    #[QueryParameter('q', type: 'string', description: 'Busca por folio de devolucion o de la venta origen.')]
    #[QueryParameter('sort_field', type: 'string', description: 'Campo de orden: fecha o diferencia.')]
    #[QueryParameter('sort_order', type: 'string', description: 'Direccion del orden: asc o desc.')]
    #[QueryParameter('filtro_venta_id', type: 'string', description: 'Ulid de la venta origen.')]
    #[QueryParameter('filtro_tipo', type: 'string', description: 'Tipo: devolucion o cambio.')]
    #[QueryParameter('filtro_fecha_desde', type: 'string', format: 'date', description: 'Fecha desde.')]
    #[QueryParameter('filtro_fecha_hasta', type: 'string', format: 'date', description: 'Fecha hasta.')]
    #[QueryParameter('filtro_sucursal_id', type: 'integer', description: 'Sucursal visible para quien tiene sucursales.todas.')]
    public function index(Request $request)
    {
        $usuario = $request->user();
        $sucursalSolicitada = $request->query->has('filtro_sucursal_id')
            ? (int) $request->query('filtro_sucursal_id')
            : null;
        $sucursalFiltro = $usuario instanceof Usuario
            ? SucursalOperacion::paraFiltro($usuario, $sucursalSolicitada)
            : null;

        $alcances = [];
        if ($request->query->has('filtro_sucursal_id') && $sucursalFiltro !== null) {
            $alcances['sucursal'] = [
                'parametro' => 'filtro_sucursal_id',
                'valor' => true,
                'aplicar' => fn (Builder $consulta) => $consulta->where('sucursal_id', $sucursalFiltro),
            ];
        }

        $listado = Listado::aplicar(
            $request,
            Devolucion::query()->with(['venta:id,ulid,cliente_id,folio', 'venta.cliente:id,nombre', 'ventaSombra:id,ulid,folio']),
            [
                'campos_ordenables' => self::CAMPOS_ORDENABLES,
                'orden_por_defecto' => 'fecha',
                'direccion_por_defecto' => 'desc',
                'filtros' => [
                    // DAT-08: el filtro recibe el ulid de la venta, el mismo id que publica VentaResource.
                    // Correccion (UI19-H6c3): Listado valida el ulid y aplica el whereHas.
                    'venta_id' => [
                        'operador' => 'relacion',
                        'tabla' => 'ventas',
                        'relacion' => 'venta',
                        'columna' => 'ulid',
                        'columna_validacion' => 'ulid',
                    ],
                    'tipo' => '=',
                    'fecha' => ['operador' => 'rango_fechas'],
                ],
                'busqueda' => ['folio', ['relacion' => 'venta', 'columna' => 'folio']],
                'alcances' => $alcances,
            ],
            ['crear' => $usuario?->tienePermiso('devoluciones.crear') ?? false],
        );

        return DevolucionResource::collection($listado['items'])->additional(['meta' => $listado['meta']]);
    }

    public function show(Devolucion $devolucion)
    {
        return new DevolucionResource(
            $devolucion->load(['venta.cliente', 'ventaSombra', 'items.variante.producto', 'items.variante.valoresAtributo.valor.atributo', 'pagos.metodoPago']),
        );
    }

    /**
     * Orquestacion: App\Aplicacion\Devoluciones\RegistrarDevolucion.
     */
    #[HeaderParameter(OperacionSupervisorHttp::CABECERA, description: 'Token opaco de supervisor para la operación autorizada.', type: 'string')]
    public function store(CrearDevolucionRequest $request, RegistrarDevolucion $registrarDevolucion, TerminalDeSesion $terminalDeSesion)
    {
        $usuario = $request->user();

        if ($usuario === null) {
            abort(401);
        }

        $terminal = $terminalDeSesion->actual($usuario, $request->hasSession() ? $request->session() : null);
        $resultado = $registrarDevolucion->ejecutar($request->toDto(), $usuario, OperacionSupervisorHttp::de($request), $terminal);

        $devolucion = $resultado['devolucion'];
        $nota = $resultado['nota_credito'];

        $devolucion->load(['venta.cliente', 'ventaSombra', 'items.variante.producto', 'items.variante.valoresAtributo.valor.atributo', 'pagos.metodoPago']);

        return response()->json([
            'data' => new DevolucionResource($devolucion),
            'nota_credito' => $nota ? ['id' => (string) $nota->getAttribute('ulid'), 'folio' => (string) $devolucion->getAttribute('folio'), 'monto_original' => DecimalApi::dinero($nota->monto_original)] : null,
        ], 201);
    }
}
