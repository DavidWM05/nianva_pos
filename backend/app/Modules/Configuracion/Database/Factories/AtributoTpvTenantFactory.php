<?php

declare(strict_types=1);

namespace App\Modules\Configuracion\Database\Factories;

use App\Modules\Configuracion\Models\AtributoTpvTenant;
use App\Modules\Configuracion\Models\ConfiguracionTpvTenant;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\DB;

/** @extends Factory<AtributoTpvTenant> */
final class AtributoTpvTenantFactory extends Factory
{
    protected $model = AtributoTpvTenant::class;

    public function definition(): array
    {
        return [
            'configuracion_id' => fn (array $a) => ConfiguracionTpvTenant::factory()->create(isset($a['tenant_id']) ? ['tenant_id' => $a['tenant_id']] : [])->getKey(),
            'tenant_id' => fn (array $a) => ConfiguracionTpvTenant::sinTenant()->whereKey($a['configuracion_id'])->firstOrFail()->getAttribute('tenant_id'),
            'atributo_id' => fn (array $a) => DB::table('atributos')->insertGetId([
                'tenant_id' => $a['tenant_id'],
                'nombre' => fake()->unique()->word(),
                'orden' => 0,
                'created_at' => now(),
            ]),
            'orden' => 0,
        ];
    }
}
