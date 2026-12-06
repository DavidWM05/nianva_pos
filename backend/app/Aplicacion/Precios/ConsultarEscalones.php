<?php

declare(strict_types=1);

namespace App\Aplicacion\Precios;

use App\Modules\Inventario\Models\ProductoVariante;
use App\Modules\Precios\Models\PrecioEscalon;
use Illuminate\Database\Eloquent\Collection;

final class ConsultarEscalones
{
    /** @return Collection<int, PrecioEscalon> */
    public function ejecutar(ProductoVariante $variante): Collection
    {
        return PrecioEscalon::query()->where('variante_id', $variante->id)->orderBy('cantidad_minima')->get();
    }
}
