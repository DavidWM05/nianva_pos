<?php

declare(strict_types=1);

namespace App\Aplicacion\Sucursales;

use App\Modules\Nucleo\Dtos\GuardarSucursalDto;
use App\Modules\Nucleo\Models\Sucursal;

final class ActualizarSucursal
{
    public function ejecutar(Sucursal $sucursal, GuardarSucursalDto $datos): Sucursal
    {
        $cambios = $datos->datos();
        if ($cambios !== []) {
            $sucursal->update($cambios);
        }

        return $sucursal->refresh();
    }
}
