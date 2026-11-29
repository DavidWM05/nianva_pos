<?php

declare(strict_types=1);

namespace App\Aplicacion\Sucursales;

use App\Aplicacion\Planes\CatalogoSucursales;
use App\Modules\Nucleo\Dtos\GuardarSucursalDto;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Services\TenantContext;

final class CrearSucursal
{
    public function __construct(private readonly CatalogoSucursales $catalogo, private readonly TenantContext $tenant) {}

    public function ejecutar(GuardarSucursalDto $datos): Sucursal
    {
        $tenantId = $this->tenant->id() ?? abort(403);

        return $this->catalogo->aprovisionar($tenantId, (string) $datos->nombre, $datos->direccion, $datos->telefono);
    }
}
