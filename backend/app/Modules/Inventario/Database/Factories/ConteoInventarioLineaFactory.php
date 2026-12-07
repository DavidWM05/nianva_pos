<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Database\Factories;

use App\Modules\Inventario\Models\ConteoInventario;
use App\Modules\Inventario\Models\ConteoInventarioLinea;
use App\Modules\Inventario\Models\Producto;
use App\Modules\Inventario\Models\ProductoVariante;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<ConteoInventarioLinea> */
final class ConteoInventarioLineaFactory extends Factory
{
    protected $model = ConteoInventarioLinea::class;

    public function definition(): array
    {
        return [
            'conteo_id' => fn () => ConteoInventario::factory()->create()->id,
            'tenant_id' => fn (array $datos) => ConteoInventario::sinTenant()->findOrFail((int) $datos['conteo_id'])->tenant_id,
            'variante_id' => fn (array $datos) => ProductoVariante::factory()
                ->for(Producto::factory()->state(['tenant_id' => $datos['tenant_id']]))->create()->id,
            'capturado_por' => fn (array $datos) => ConteoInventario::sinTenant()->findOrFail((int) $datos['conteo_id'])->creado_por,
            'clave_lote' => 'sin-lote',
            'existencia_al_capturar' => '0.000',
            'contado' => '1.000',
            'capturado_en' => fn () => now(),
        ];
    }
}
