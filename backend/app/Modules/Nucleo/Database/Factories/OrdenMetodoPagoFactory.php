<?php

declare(strict_types=1);

namespace App\Modules\Nucleo\Database\Factories;

use App\Modules\Nucleo\Models\MetodoPago;
use App\Modules\Nucleo\Models\OrdenMetodoPago;
use App\Modules\Nucleo\Support\TenantParaFactory;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<OrdenMetodoPago> */
final class OrdenMetodoPagoFactory extends Factory
{
    protected $model = OrdenMetodoPago::class;

    public function definition(): array
    {
        return [
            'tenant_id' => fn () => TenantParaFactory::id(),
            'metodo_pago_id' => fn (array $a) => MetodoPago::factory()->create(['tenant_id' => $a['tenant_id']])->id,
            'orden' => 1,
        ];
    }
}
