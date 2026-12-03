<?php

declare(strict_types=1);

namespace App\Modules\Configuracion\Database\Factories;

use App\Modules\Configuracion\Enums\HerramientaTpv;
use App\Modules\Configuracion\Models\ConfiguracionTpvTenant;
use App\Modules\Configuracion\Models\HerramientaTpvTenant;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<HerramientaTpvTenant> */
final class HerramientaTpvTenantFactory extends Factory
{
    protected $model = HerramientaTpvTenant::class;

    public function definition(): array
    {
        return [
            'configuracion_id' => fn (array $a) => ConfiguracionTpvTenant::factory()->create(isset($a['tenant_id']) ? ['tenant_id' => $a['tenant_id']] : [])->getKey(),
            'tenant_id' => fn (array $a) => ConfiguracionTpvTenant::sinTenant()->whereKey($a['configuracion_id'])->firstOrFail()->getAttribute('tenant_id'),
            'herramienta' => HerramientaTpv::Caja,
            'orden' => 0,
        ];
    }
}
