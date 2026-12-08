<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Inventario\Http\Requests\GuardarMotivoAjusteRequest;
use App\Modules\Inventario\Http\Resources\MotivoAjusteResource;
use App\Modules\Inventario\Models\MotivoAjuste;
use App\Modules\Inventario\Services\MotivoAjusteService;
use App\Modules\Nucleo\Services\TenantContext;
use Dedoc\Scramble\Attributes\QueryParameter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/**
 * D28: catálogo de motivos de ajuste del tenant. Se consulta con inventario.ver; crear, editar y
 * desactivar piden inventario.editar (ver las rutas), así que los tres permisos del meta salen
 * de él. Con `solo_activos=1` devuelve la lista plana para el selector del movimiento manual.
 */
class MotivoAjusteController extends Controller
{
    public function __construct(private readonly MotivoAjusteService $motivos) {}

    #[QueryParameter('page', type: 'integer', description: 'Pagina solicitada.')]
    #[QueryParameter('rows', type: 'integer', description: 'Filas por pagina (1 a 100).')]
    #[QueryParameter('q', type: 'string', description: 'Busca por nombre.')]
    #[QueryParameter('solo_activos', type: 'boolean', description: 'Lista plana de los activos, por nombre, para el selector.')]
    #[QueryParameter('filtro_nombre', type: 'string', description: 'Nombre.')]
    #[QueryParameter('filtro_tipo', type: 'string', description: 'ajuste o merma; vacio para todos.')]
    #[QueryParameter('filtro_activo', type: 'string', description: 'Activo (1), inactivo (0); vacio para todos.')]
    #[QueryParameter('sort_field', type: 'string', description: 'Campo de orden: nombre o created_at.')]
    #[QueryParameter('sort_order', type: 'string', description: 'Direccion del orden: asc o desc.')]
    public function index(Request $request): AnonymousResourceCollection
    {
        if ($request->boolean('solo_activos')) {
            return MotivoAjusteResource::collection($this->motivos->activos());
        }

        $listado = $this->motivos->listado($request, $this->permisosDe($request));

        return MotivoAjusteResource::collection($listado['items'])->additional(['meta' => $listado['meta']]);
    }

    public function show(Request $request, MotivoAjuste $motivoAjuste): MotivoAjusteResource
    {
        return (new MotivoAjusteResource($motivoAjuste))->additional(['meta' => ['permisos' => $this->permisosDe($request)]]);
    }

    public function store(GuardarMotivoAjusteRequest $request): JsonResponse
    {
        $motivo = $this->motivos->crear((int) app(TenantContext::class)->id(), $request->toDto()->datos());

        return (new MotivoAjusteResource($motivo))->response()->setStatusCode(201);
    }

    public function update(GuardarMotivoAjusteRequest $request, MotivoAjuste $motivoAjuste): MotivoAjusteResource
    {
        return new MotivoAjusteResource($this->motivos->actualizar($motivoAjuste, $request->toDto()->datos()));
    }

    public function desactivar(MotivoAjuste $motivoAjuste): MotivoAjusteResource
    {
        return new MotivoAjusteResource($this->motivos->desactivar($motivoAjuste));
    }

    /**
     * @return array{crear: bool, editar: bool, eliminar: bool}
     */
    private function permisosDe(Request $request): array
    {
        $usuario = $request->user();
        $edita = $usuario !== null && $usuario->tienePermiso('inventario.editar');

        return ['crear' => $edita, 'editar' => $edita, 'eliminar' => $edita];
    }
}
