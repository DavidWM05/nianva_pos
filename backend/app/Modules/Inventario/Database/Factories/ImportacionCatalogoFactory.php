<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Database\Factories;

use App\Modules\Inventario\Models\ImportacionCatalogo;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Support\TenantParaFactory;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<ImportacionCatalogo> */
final class ImportacionCatalogoFactory extends Factory
{
    protected $model = ImportacionCatalogo::class;

    public function definition(): array
    {
        return [
            'tenant_id' => fn () => TenantParaFactory::id(),
            'sucursal_id' => fn (array $datos) => Sucursal::factory()->create(['tenant_id' => $datos['tenant_id']])->id,
            'estado' => 'vista_previa',
            'archivo' => fn () => 'importaciones-catalogo/'.fake()->uuid().'.csv',
            'actualizar' => false,
            'resumen' => ['crear' => 0, 'actualizar' => 0, 'omitir' => 0, 'variantes' => ['crear' => 0, 'actualizar' => 0, 'omitir' => 0], 'categorias' => [], 'departamentos' => [], 'avisos' => []],
            'errores' => [],
            'vence_en' => fn () => now()->addDay(),
        ];
    }
}
