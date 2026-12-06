<?php

declare(strict_types=1);

namespace App\Modules\Tpv\Database\Factories;

use App\Modules\Crm\Models\Cliente;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Terminal;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Support\TenantParaFactory;
use App\Modules\Tpv\Models\VentaSuspendida;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<VentaSuspendida> */
final class VentaSuspendidaFactory extends Factory
{
    protected $model = VentaSuspendida::class;

    public function definition(): array
    {
        return [
            'sucursal_id' => fn (array $a) => Sucursal::factory()->create([
                'tenant_id' => $a['tenant_id'] ?? TenantParaFactory::id(),
            ])->id,
            'tenant_id' => fn (array $a) => Sucursal::sinTenant()->whereKey($a['sucursal_id'])->firstOrFail()->tenant_id,
            'terminal_id' => fn (array $a) => Terminal::factory()->create([
                'tenant_id' => $a['tenant_id'],
                'sucursal_id' => $a['sucursal_id'],
            ])->id,
            'usuario_id' => fn (array $a) => Usuario::factory()->create([
                'tenant_id' => $a['tenant_id'],
                'sucursal_id' => $a['sucursal_id'],
            ])->id,
            'cliente_id' => fn (array $a) => Cliente::factory()->create(['tenant_id' => $a['tenant_id']])->id,
            'lista_precio_id' => null,
            'etiqueta' => null,
        ];
    }
}
