<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Support;

use App\Modules\Inventario\Models\MotivoAjuste;

/**
 * D28: los motivos de ajuste con que arranca cada tenant. Los siembran el seeder base y
 * AplicarPerfilGiro; busca por nombre, así que sembrar dos veces no duplica ni pisa
 * un motivo que el negocio ya editó o desactivó.
 */
final class MotivosAjusteBase
{
    /** @var array<string, 'ajuste'|'merma'> */
    public const MOTIVOS = [
        'Dañado' => 'merma',
        'Caducado' => 'merma',
        'Robo o extravío' => 'merma',
        'Consumo interno' => 'merma',
        'Corrección' => 'ajuste',
    ];

    /** Devuelve cuántos motivos creó. */
    public static function sembrar(int $tenantId): int
    {
        $creados = 0;
        foreach (self::MOTIVOS as $nombre => $tipo) {
            $motivo = MotivoAjuste::sinTenant()->firstOrCreate(
                ['tenant_id' => $tenantId, 'nombre' => $nombre],
                ['tipo' => $tipo, 'activo' => true],
            );
            $creados += $motivo->wasRecentlyCreated ? 1 : 0;
        }

        return $creados;
    }
}
