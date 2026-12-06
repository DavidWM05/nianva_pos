<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Http\Controllers;

use App\Aplicacion\Inventario\RegistrarMovimiento;
use App\Http\Controllers\Controller;
use App\Modules\Inventario\Http\Requests\RegistrarMovimientoRequest;
use App\Modules\Inventario\Http\Resources\MovimientoInventarioResource;

final class MovimientoInventarioController extends Controller
{
    public function store(RegistrarMovimientoRequest $request, RegistrarMovimiento $registrar): MovimientoInventarioResource
    {
        $movimiento = $registrar->ejecutar($request->toDto());

        return new MovimientoInventarioResource($movimiento);
    }
}
