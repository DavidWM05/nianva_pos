<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Database\Seeders;

use App\Modules\Inventario\Support\MotivosAjusteBase;
use App\Modules\Nucleo\Models\Tenant;
use Illuminate\Database\Seeder;

/** D28: siembra los motivos de ajuste base en cada tenant, sin duplicar (MotivosAjusteBase). */
class MotivosAjusteSeeder extends Seeder
{
    public function run(): void
    {
        foreach (Tenant::query()->pluck('id') as $tenantId) {
            MotivosAjusteBase::sembrar((int) $tenantId);
        }
    }
}
