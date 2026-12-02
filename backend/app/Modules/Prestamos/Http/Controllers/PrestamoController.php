<?php

namespace App\Modules\Prestamos\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Nucleo\Services\TenantContext;
use App\Modules\Nucleo\Support\Listado;
use App\Modules\Prestamos\Http\Requests\CrearPrestamoRequest;
use App\Modules\Prestamos\Http\Requests\RegistrarPagoPrestamoRequest;
use App\Modules\Prestamos\Http\Resources\PrestamoResource;
use App\Modules\Prestamos\Models\Prestamo;
use App\Modules\Prestamos\Services\PrestamoService;
use Dedoc\Scramble\Attributes\QueryParameter;
use Illuminate\Http\Request;

class PrestamoController extends Controller
{
    private const CAMPOS_ORDENABLES = ['id', 'monto', 'saldo_pendiente', 'fecha_prestamo', 'created_at'];

    public function __construct(private readonly PrestamoService $prestamoService) {}

    public function show(Prestamo $prestamo)
    {
        $prestamo->load('pagos');

        return new PrestamoResource($prestamo);
    }

    #[QueryParameter('page', type: 'integer', description: 'Pagina solicitada.')]
    #[QueryParameter('rows', type: 'integer', description: 'Filas por pagina (1 a 100).')]
    #[QueryParameter('q', type: 'string', description: 'Busca por referencia o proveedor.')]
    #[QueryParameter('sort_field', type: 'string', description: 'Campo de orden.')]
    #[QueryParameter('sort_order', type: 'string', description: 'Direccion del orden: asc o desc.')]
    public function index(Request $request)
    {
        $listado = Listado::aplicar(
            $request,
            Prestamo::with(['pagos', 'proveedor:id,razon_social']),
            [
                'campos_ordenables' => self::CAMPOS_ORDENABLES,
                'orden_por_defecto' => 'id',
                'direccion_por_defecto' => 'desc',
                'busqueda' => ['referencia', ['relacion' => 'proveedor', 'columna' => 'razon_social']],
            ],
            $this->permisosDe($request, 'prestamos', ['ver', 'crear', 'pagar']),
        );

        return PrestamoResource::collection($listado['items'])->additional(['meta' => $listado['meta']]);
    }

    public function store(CrearPrestamoRequest $request)
    {
        $datos = $request->toDto()->datos();
        $datos['tenant_id'] = app(TenantContext::class)->id();

        return (new PrestamoResource($this->prestamoService->registrar($datos)))->response()->setStatusCode(201);
    }

    public function registrarPago(RegistrarPagoPrestamoRequest $request, int $id)
    {
        return response()->json(['data' => $this->prestamoService->registrarPago($id, $request->toDto()->datosParaServicio())]);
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
