<?php

declare(strict_types=1);

namespace App\Modules\Precios\Database\Factories;

use App\Modules\Inventario\Models\Producto;
use App\Modules\Inventario\Models\ProductoVariante;
use App\Modules\Nucleo\Support\TenantParaFactory;
use App\Modules\Precios\Models\PrecioEscalon;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<PrecioEscalon> */
final class PrecioEscalonFactory extends Factory
{
    protected $model = PrecioEscalon::class;

    public function definition(): array
    {
        return [
            'tenant_id' => fn (array $a) => isset($a['variante_id'])
                ? ProductoVariante::query()->withoutGlobalScopes()->whereKey($a['variante_id'])->firstOrFail()->producto()->withoutGlobalScopes()->firstOrFail()->getAttribute('tenant_id')
                : TenantParaFactory::id(),
            'variante_id' => fn (array $a) => ProductoVariante::factory()->create([
                'producto_id' => Producto::factory()->create(['tenant_id' => $a['tenant_id']])->id,
            ])->id,
            'cantidad_minima' => '12.000',
            'precio' => '80.00',
        ];
    }
}
