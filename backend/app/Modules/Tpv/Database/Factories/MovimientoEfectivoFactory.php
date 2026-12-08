<?php

declare(strict_types=1);

namespace App\Modules\Tpv\Database\Factories;

use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Support\TenantParaFactory;
use App\Modules\Tpv\Models\CajaSesion;
use App\Modules\Tpv\Models\MovimientoEfectivo;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<MovimientoEfectivo> */
final class MovimientoEfectivoFactory extends Factory
{
    protected $model = MovimientoEfectivo::class;

    public function definition(): array
    {
        return [
            'tenant_id' => fn () => TenantParaFactory::id(),
            'caja_sesion_id' => fn (array $datos) => CajaSesion::factory()->for(
                Sucursal::factory()->state(['tenant_id' => $datos['tenant_id']]),
            )->create()->id,
            'usuario_id' => fn (array $datos) => Usuario::factory()->create([
                'tenant_id' => $datos['tenant_id'],
                'sucursal_id' => CajaSesion::query()->withoutGlobalScopes()->whereKey($datos['caja_sesion_id'])->firstOrFail()->getAttribute('sucursal_id'),
            ])->id,
            'tipo' => 'retiro',
            'monto' => '25.00',
            'motivo' => 'Retiro a la bóveda',
            'folio' => fn () => 'EF-'.fake()->unique()->numerify('########'),
            'estado' => 'activo',
        ];
    }
}
