<?php

declare(strict_types=1);

namespace App\Modules\Configuracion\Database\Factories;

use App\Modules\Configuracion\Models\AtributoTpvTerminal;
use App\Modules\Configuracion\Models\ConfiguracionTpvTerminal;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\DB;

/** @extends Factory<AtributoTpvTerminal> */
final class AtributoTpvTerminalFactory extends Factory
{
    protected $model = AtributoTpvTerminal::class;

    public function definition(): array
    {
        return [
            'configuracion_id' => fn (array $a) => ConfiguracionTpvTerminal::factory()->create(isset($a['tenant_id']) ? ['tenant_id' => $a['tenant_id']] : [])->getKey(),
            'tenant_id' => fn (array $a) => ConfiguracionTpvTerminal::sinTenant()->whereKey($a['configuracion_id'])->firstOrFail()->getAttribute('tenant_id'),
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
