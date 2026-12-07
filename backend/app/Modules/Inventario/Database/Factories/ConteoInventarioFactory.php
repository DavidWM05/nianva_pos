<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Database\Factories;

use App\Modules\Inventario\Models\ConteoInventario;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Support\TenantParaFactory;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<ConteoInventario> */
final class ConteoInventarioFactory extends Factory
{
    protected $model = ConteoInventario::class;

    public function definition(): array
    {
        return [
            'tenant_id' => fn () => TenantParaFactory::id(),
            'sucursal_id' => fn (array $datos) => Sucursal::factory()->create(['tenant_id' => $datos['tenant_id']])->id,
            'creado_por' => fn (array $datos) => Usuario::factory()->create([
                'tenant_id' => $datos['tenant_id'], 'sucursal_id' => $datos['sucursal_id'],
            ])->id,
            'folio' => fake()->unique()->bothify('IF-####-####'),
            'alcance' => 'total',
            'seleccion' => [],
            'ciego' => true,
            'estado' => 'borrador',
        ];
    }
}
