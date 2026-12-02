<?php

declare(strict_types=1);

namespace App\Modules\Nucleo\Http\Controllers;

use App\Aplicacion\Planes\CatalogoSucursales;
use App\Aplicacion\Planes\CuotasPlan;
use App\Aplicacion\Sucursales\ActualizarSucursal;
use App\Aplicacion\Sucursales\CambiarEstadoSucursal;
use App\Aplicacion\Sucursales\CrearSucursal;
use App\Http\Controllers\Controller;
use App\Modules\Nucleo\Http\Requests\CambiarEstadoSucursalRequest;
use App\Modules\Nucleo\Http\Requests\GuardarSucursalRequest;
use App\Modules\Nucleo\Http\Resources\SucursalResource;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Services\TenantContext;
use App\Modules\Nucleo\Support\Listado;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class SucursalAdministracionController extends Controller
{
    public function adminIndex(Request $request, TenantContext $tenant, CuotasPlan $cuotas, CatalogoSucursales $catalogo): AnonymousResourceCollection
    {
        $tenantId = $tenant->id() ?? abort(403);
        $listado = Listado::aplicar(
            $request,
            $catalogo->consulta(),
            [
                'campos_ordenables' => ['nombre', 'activo', 'created_at'],
                'orden_por_defecto' => 'nombre',
                'filtros' => ['activo' => '='],
                'busqueda' => ['nombre', 'direccion'],
            ],
            ['ver' => true],
        );

        return SucursalResource::collection($listado['items'])->additional([
            'meta' => [...$listado['meta'], 'limite' => $cuotas->estado($tenantId)['sucursales']],
        ]);
    }

    public function show(Sucursal $sucursal): SucursalResource
    {
        return new SucursalResource($sucursal);
    }

    public function store(GuardarSucursalRequest $request, CrearSucursal $crear): SucursalResource
    {
        return new SucursalResource($crear->ejecutar($request->toDto()));
    }

    public function update(GuardarSucursalRequest $request, Sucursal $sucursal, ActualizarSucursal $actualizar): SucursalResource
    {
        return new SucursalResource($actualizar->ejecutar($sucursal, $request->toDto()));
    }

    public function estado(CambiarEstadoSucursalRequest $request, Sucursal $sucursal, CambiarEstadoSucursal $cambiar): SucursalResource
    {
        return new SucursalResource($cambiar->ejecutar($sucursal, $request->toDto()->activo));
    }
}
