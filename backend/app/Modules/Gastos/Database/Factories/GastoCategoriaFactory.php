<?php

declare(strict_types=1);

namespace App\Modules\Gastos\Database\Factories;

use App\Modules\Gastos\Models\GastoCategoria;
use App\Modules\Nucleo\Models\Tenant;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<GastoCategoria> */
class GastoCategoriaFactory extends Factory
{
    protected $model = GastoCategoria::class;

    public function definition(): array
    {
        return ['tenant_id' => Tenant::factory(), 'nombre' => fake()->unique()->word(), 'activo' => true, 'orden' => 0];
    }
}
