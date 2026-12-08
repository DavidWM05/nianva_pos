<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Database\Factories;

use App\Modules\Inventario\Models\MotivoAjuste;
use App\Modules\Nucleo\Support\TenantParaFactory;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<MotivoAjuste> */
class MotivoAjusteFactory extends Factory
{
    protected $model = MotivoAjuste::class;

    public function definition(): array
    {
        return [
            'tenant_id' => fn () => TenantParaFactory::id(),
            'nombre' => fake()->unique()->words(2, true),
            'tipo' => fake()->randomElement(['ajuste', 'merma']),
            'activo' => true,
        ];
    }
}
