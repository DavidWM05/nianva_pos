<?php

declare(strict_types=1);

namespace App\Modules\Configuracion\Database\Factories;

use App\Modules\Configuracion\Models\ConfiguracionTpvTenant;
use App\Modules\Configuracion\Support\CamposConfiguracionTpv;
use App\Modules\Nucleo\Support\TenantParaFactory;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<ConfiguracionTpvTenant> */
final class ConfiguracionTpvTenantFactory extends Factory
{
    protected $model = ConfiguracionTpvTenant::class;

    public function definition(): array
    {
        return [
            ...array_diff_key(CamposConfiguracionTpv::delGiro(null), array_flip(CamposConfiguracionTpv::LISTAS)),
            'tenant_id' => fn () => TenantParaFactory::id(),
        ];
    }
}
