<?php

declare(strict_types=1);

namespace App\Modules\Tpv\Database\Factories;

use App\Modules\Inventario\Models\Producto;
use App\Modules\Inventario\Models\ProductoVariante;
use App\Modules\Tpv\Models\VentaSuspendida;
use App\Modules\Tpv\Models\VentaSuspendidaLinea;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<VentaSuspendidaLinea> */
final class VentaSuspendidaLineaFactory extends Factory
{
    protected $model = VentaSuspendidaLinea::class;

    public function definition(): array
    {
        return [
            'venta_suspendida_id' => fn () => VentaSuspendida::factory()->create()->id,
            'variante_id' => fn (array $a) => ProductoVariante::factory()->create([
                'producto_id' => Producto::factory()->create([
                    'tenant_id' => VentaSuspendida::query()->withoutGlobalScopes()->whereKey($a['venta_suspendida_id'])->firstOrFail()->getAttribute('tenant_id'),
                ])->id,
            ])->id,
            'presentacion_id' => null,
            'cantidad' => 1,
        ];
    }
}
