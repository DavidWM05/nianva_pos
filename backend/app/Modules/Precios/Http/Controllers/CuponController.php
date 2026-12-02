<?php

declare(strict_types=1);

namespace App\Modules\Precios\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Nucleo\Services\TenantContext;
use App\Modules\Nucleo\Support\DecimalApi;
use App\Modules\Nucleo\Support\Listado;
use App\Modules\Precios\Exceptions\CuponInvalidoException;
use App\Modules\Precios\Http\Requests\GuardarCuponRequest;
use App\Modules\Precios\Http\Requests\ValidarCuponRequest;
use App\Modules\Precios\Http\Resources\CuponResource;
use App\Modules\Precios\Models\Cupon;
use App\Modules\Precios\Services\PricingService;
use App\Modules\Precios\Support\AlcancesVigencia;
use App\Modules\Precios\Support\Carrito;
use App\Modules\Precios\Support\ContextoPrecio;
use Carbon\CarbonImmutable;
use Dedoc\Scramble\Attributes\QueryParameter;
use Illuminate\Http\Request;

/**
 * Sin campos condicionales (ver ReglaPrecioController) -- formulario
 * simple, mismo esquema de siempre.
 */
class CuponController extends Controller
{
    private const CAMPOS_ORDENABLES = ['codigo', 'nombre', 'fecha_inicio', 'fecha_fin', 'created_at'];

    #[QueryParameter('page', type: 'integer', description: 'Pagina solicitada.')]
    #[QueryParameter('rows', type: 'integer', description: 'Filas por pagina (1 a 100).')]
    #[QueryParameter('q', type: 'string', description: 'Busca por codigo o nombre.')]
    #[QueryParameter('filtro_nombre', type: 'string', description: 'Codigo o nombre.')]
    #[QueryParameter('filtro_tipo', type: 'string', description: 'Tipo de cupon.')]
    #[QueryParameter('filtro_activo', type: 'string', description: 'Activo (1), inactivo (0); vacio para todos.')]
    #[QueryParameter('filtro_vigencia', type: 'string', description: 'vigentes, vencidos o futuros.')]
    #[QueryParameter('sort_field', type: 'string', description: 'Campo de orden.')]
    #[QueryParameter('sort_order', type: 'string', description: 'Direccion del orden: asc o desc.')]
    public function index(Request $request)
    {
        $listado = Listado::aplicar(
            $request,
            Cupon::query(),
            [
                'campos_ordenables' => self::CAMPOS_ORDENABLES,
                'orden_por_defecto' => 'nombre',
                'filtros' => [
                    'nombre' => ['operador' => 'like', 'columnas' => ['nombre', 'codigo']],
                    'tipo' => '=',
                    'activo' => '=',
                ],
                'filtros_por_defecto' => ['activo' => true],
                'busqueda' => ['nombre', 'codigo'],
                'alcances' => AlcancesVigencia::para('vigencia'),
            ],
            [
                'crear' => $request->user()?->tienePermiso('cupones.crear') ?? false,
                'editar' => $request->user()?->tienePermiso('cupones.editar') ?? false,
                'eliminar' => $request->user()?->tienePermiso('cupones.eliminar') ?? false,
            ],
        );

        return CuponResource::collection($listado['items'])->additional(['meta' => $listado['meta']]);
    }

    public function show(Request $request, Cupon $cupon)
    {
        $usuario = $request->user();

        return response()->json([
            'data' => new CuponResource($cupon),
            'meta' => [
                'permisos' => [
                    'editar' => $usuario->tienePermiso('cupones.editar'),
                    'eliminar' => $usuario->tienePermiso('cupones.eliminar'),
                ],
            ],
        ]);
    }

    public function store(GuardarCuponRequest $request)
    {
        $datos = $request->toDto()->datosPresentes();
        $datos['tenant_id'] = app(TenantContext::class)->id();
        $datos['activo'] = true;

        $cupon = Cupon::create($datos);

        return (new CuponResource($cupon))->response()->setStatusCode(201);
    }

    public function update(GuardarCuponRequest $request, Cupon $cupon)
    {
        $cupon->update($request->toDto()->datosPresentes());

        return new CuponResource($cupon);
    }

    public function desactivar(Cupon $cupon)
    {
        $cupon->update(['activo' => false]);

        return new CuponResource($cupon);
    }

    /**
     * Usado desde la pantalla de venta (TPV), no desde este modulo -- por
     * eso el permiso es `ventas.crear`, no `cupones.ver`: un vendedor
     * puede aplicar un cupon existente sin poder administrar el catalogo
     * de cupones. Nunca calcula el descuento en el frontend -- misma
     * autoridad de precios que VentaService (PrecioService::aplicarCupon()),
     * que ya valida vigencia y lanza CuponInvalidoException (mapeada a
     * 422 en bootstrap/app.php) si el codigo no existe/esta inactivo/fuera
     * de rango.
     */
    public function validar(ValidarCuponRequest $request, PricingService $pricingService)
    {
        $dto = $request->toDto();
        $resultado = $pricingService->cotizar(new Carrito([], $dto->codigo, $dto->total), new ContextoPrecio((int) app(TenantContext::class)->id(), $dto->sucursalId, null, CarbonImmutable::now()));
        $aplicado = $resultado->cupon ?? throw new CuponInvalidoException($dto->codigo);
        $cupon = $aplicado->modelo();

        return response()->json([
            'data' => [
                'cupon' => [
                    'id' => $cupon->id,
                    'codigo' => $cupon->codigo,
                    'nombre' => $cupon->nombre,
                    /** @var 'porcentaje'|'monto_fijo' */
                    'tipo' => $cupon->tipo,
                    'porcentaje' => $cupon->getAttribute('porcentaje') === null ? null : DecimalApi::tasa((string) $cupon->getAttribute('porcentaje')),
                    'monto' => $cupon->getAttribute('monto') === null ? null : DecimalApi::dinero((string) $cupon->getAttribute('monto')),
                ],
                'descuento' => DecimalApi::dinero($aplicado->descuento),
                'total_con_descuento' => DecimalApi::dinero($resultado->total),
            ],
        ]);
    }
}
