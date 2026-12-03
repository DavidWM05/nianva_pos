<?php

declare(strict_types=1);

namespace App\Modules\Configuracion\Database\Factories;

use App\Modules\Configuracion\Enums\HerramientaTpv;
use App\Modules\Configuracion\Models\ConfiguracionTpvTerminal;
use App\Modules\Configuracion\Models\HerramientaTpvTerminal;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<HerramientaTpvTerminal> */
final class HerramientaTpvTerminalFactory extends Factory
{
    protected $model = HerramientaTpvTerminal::class;

    public function definition(): array
    {
        return [
            'configuracion_id' => fn (array $a) => ConfiguracionTpvTerminal::factory()->create(isset($a['tenant_id']) ? ['tenant_id' => $a['tenant_id']] : [])->getKey(),
            'tenant_id' => fn (array $a) => ConfiguracionTpvTerminal::sinTenant()->whereKey($a['configuracion_id'])->firstOrFail()->getAttribute('tenant_id'),
            'herramienta' => HerramientaTpv::Caja,
            'orden' => 0,
        ];
    }
}
