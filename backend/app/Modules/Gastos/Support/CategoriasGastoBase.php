<?php

declare(strict_types=1);

namespace App\Modules\Gastos\Support;

use App\Modules\Gastos\Models\GastoCategoria;

final class CategoriasGastoBase
{
    public static function sembrar(int $tenant): void
    {
        self::otros($tenant);
        foreach (['Renta', 'Servicios (luz, agua, internet)', 'Sueldos', 'Limpieza', 'Papelería', 'Mantenimiento', 'Transporte'] as $orden => $nombre) {
            GastoCategoria::sinTenant()->firstOrCreate(
                ['tenant_id' => $tenant, 'nombre' => $nombre],
                ['activo' => true, 'orden' => $orden + 1],
            );
        }
    }

    public static function otros(int $tenant): GastoCategoria
    {
        return GastoCategoria::sinTenant()->firstOrCreate(
            ['tenant_id' => $tenant, 'nombre' => 'Otros'],
            ['activo' => true, 'es_sistema' => true, 'orden' => 8],
        );
    }
}
