<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Database\Factories;

use App\Modules\Inventario\Models\InventarioLote;
use App\Modules\Inventario\Models\Producto;
use App\Modules\Inventario\Models\ProductoVariante;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Support\TenantParaFactory;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<InventarioLote> */
final class InventarioLoteFactory extends Factory
{
    protected $model = InventarioLote::class;

    public function definition(): array
    {
        return [
            'tenant_id' => fn () => TenantParaFactory::id(),
            'sucursal_id' => fn (array $datos) => Sucursal::factory()->create(['tenant_id' => $datos['tenant_id']])->id,
            'variante_id' => fn (array $datos) => ProductoVariante::factory()->for(Producto::factory()->state([
                'tenant_id' => $datos['tenant_id'],
                'maneja_lotes' => true,
            ]))->create()->id,
            'codigo' => fake()->unique()->bothify('LOTE-##??'),
            'fecha_caducidad' => null,
            'caducidad_precision' => null,
            'cantidad' => '1.000',
        ];
    }
}
