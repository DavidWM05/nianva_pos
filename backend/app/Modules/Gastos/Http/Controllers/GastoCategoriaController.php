<?php

declare(strict_types=1);

namespace App\Modules\Gastos\Http\Controllers;

use App\Aplicacion\Gastos\AdministrarGastoCategoria;
use App\Modules\Gastos\Http\Requests\GuardarGastoCategoriaRequest;
use App\Modules\Gastos\Http\Resources\GastoCategoriaResource;
use App\Modules\Gastos\Models\GastoCategoria;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Services\TenantContext;
use App\Modules\Nucleo\Support\Listado;
use Dedoc\Scramble\Attributes\QueryParameter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;

final class GastoCategoriaController
{
    #[QueryParameter('filtro_activo', type: 'boolean', description: 'Filtra categorías activas. Vacío incluye todas.')]
    public function index(Request $request, AdministrarGastoCategoria $administrar): AnonymousResourceCollection
    {
        $usuario = $request->user();
        $edita = $usuario instanceof Usuario && $usuario->tienePermiso('configuracion.editar');
        $listado = Listado::aplicar($request, $administrar->consulta(), [
            'campos_ordenables' => ['orden', 'nombre'],
            'filtros' => ['activo' => '='],
            'filtros_por_defecto' => ['activo' => true],
            'busqueda' => ['nombre'],
        ], ['crear' => $edita, 'editar' => $edita, 'eliminar' => $edita]);

        return GastoCategoriaResource::collection($listado['items'])->additional(['meta' => $listado['meta']]);
    }

    public function opciones(AdministrarGastoCategoria $administrar): AnonymousResourceCollection
    {
        return GastoCategoriaResource::collection($administrar->opciones());
    }

    public function show(GastoCategoria $categoria): GastoCategoriaResource
    {
        return new GastoCategoriaResource($categoria);
    }

    public function store(GuardarGastoCategoriaRequest $request, AdministrarGastoCategoria $administrar, TenantContext $contexto): JsonResponse
    {
        $tenant = $contexto->id();
        abort_if($tenant === null, 500);
        $categoria = $administrar->crear($tenant, $request->toDto());

        return (new GastoCategoriaResource($categoria))->response()->setStatusCode(201);
    }

    public function update(GuardarGastoCategoriaRequest $request, GastoCategoria $categoria, AdministrarGastoCategoria $administrar): GastoCategoriaResource
    {
        return new GastoCategoriaResource($administrar->actualizar($categoria, $request->toDto()));
    }

    public function destroy(GastoCategoria $categoria, AdministrarGastoCategoria $administrar): Response
    {
        $administrar->eliminar($categoria);

        return response()->noContent();
    }
}
