<?php

declare(strict_types=1);

namespace App\Modules\Precios\Http\Controllers;

use App\Aplicacion\Precios\ConsultarEscalones;
use App\Aplicacion\Precios\GuardarEscalones;
use App\Modules\Inventario\Models\ProductoVariante;
use App\Modules\Precios\Http\Requests\GuardarEscalonesRequest;
use App\Modules\Precios\Http\Resources\PrecioEscalonResource;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

final class PrecioEscalonController
{
    public function listar(ProductoVariante $variante, ConsultarEscalones $consulta): AnonymousResourceCollection
    {
        return PrecioEscalonResource::collection($consulta->ejecutar($variante));
    }

    public function guardar(GuardarEscalonesRequest $request, ProductoVariante $variante, GuardarEscalones $accion): AnonymousResourceCollection
    {
        return PrecioEscalonResource::collection($accion->ejecutar($variante, $request->toDto()));
    }
}
