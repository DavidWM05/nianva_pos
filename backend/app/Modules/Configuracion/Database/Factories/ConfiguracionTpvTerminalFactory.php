<?php

declare(strict_types=1);

namespace App\Modules\Configuracion\Database\Factories;

use App\Modules\Configuracion\Models\ConfiguracionTpvTerminal;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Terminal;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<ConfiguracionTpvTerminal> */
final class ConfiguracionTpvTerminalFactory extends Factory
{
    protected $model = ConfiguracionTpvTerminal::class;

    public function definition(): array
    {
        return [
            'terminal_id' => function (array $a): int {
                $sucursal = Sucursal::factory()->create(isset($a['tenant_id']) ? ['tenant_id' => $a['tenant_id']] : []);

                return Terminal::factory()->create(['tenant_id' => $sucursal->tenant_id, 'sucursal_id' => $sucursal->id])->id;
            },
            'tenant_id' => fn (array $a) => Terminal::sinTenant()->whereKey($a['terminal_id'])->firstOrFail()->tenant_id,
        ];
    }
}
