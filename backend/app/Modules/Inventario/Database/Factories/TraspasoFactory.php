<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Database\Factories;

use App\Modules\Inventario\Models\Traspaso;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Support\TenantParaFactory;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Traspaso> */
final class TraspasoFactory extends Factory
{
    protected $model = Traspaso::class;

    public function definition(): array
    {
        return [
            'tenant_id' => fn () => TenantParaFactory::id(),
            'sucursal_origen_id' => fn (array $datos) => Sucursal::factory()->create(['tenant_id' => $datos['tenant_id']])->id,
            'sucursal_destino_id' => fn (array $datos) => Sucursal::factory()->create(['tenant_id' => $datos['tenant_id']])->id,
            'enviado_por' => fn (array $datos) => Usuario::factory()->create([
                'tenant_id' => $datos['tenant_id'], 'sucursal_id' => $datos['sucursal_origen_id'],
            ])->id,
            'enviado_en' => fn () => now(),
            'folio' => fake()->unique()->bothify('TR-####-####'),
            'estado' => 'en_transito',
        ];
    }
}
