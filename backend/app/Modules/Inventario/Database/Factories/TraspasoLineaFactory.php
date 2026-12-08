<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Database\Factories;

use App\Modules\Inventario\Models\Producto;
use App\Modules\Inventario\Models\ProductoVariante;
use App\Modules\Inventario\Models\Traspaso;
use App\Modules\Inventario\Models\TraspasoLinea;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<TraspasoLinea> */
final class TraspasoLineaFactory extends Factory
{
    protected $model = TraspasoLinea::class;

    public function definition(): array
    {
        return [
            'traspaso_id' => fn () => Traspaso::factory()->create()->id,
            'tenant_id' => fn (array $datos) => Traspaso::sinTenant()->findOrFail((int) $datos['traspaso_id'])->tenant_id,
            'variante_id' => fn (array $datos) => ProductoVariante::factory()
                ->for(Producto::factory()->state(['tenant_id' => $datos['tenant_id']]))->create()->id,
            'cantidad_enviada' => '1.000',
            'costo_unitario' => '1.00',
        ];
    }
}
