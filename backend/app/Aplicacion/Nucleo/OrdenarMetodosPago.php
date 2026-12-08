<?php

declare(strict_types=1);

namespace App\Aplicacion\Nucleo;

use App\Modules\Nucleo\Dtos\OrdenMetodosPagoDto;
use App\Modules\Nucleo\Models\OrdenMetodoPago;
use App\Modules\Nucleo\Models\Tenant;
use Illuminate\Support\Facades\DB;

/**
 * D27: reemplaza el orden de los métodos de cobro del negocio. Se escribe fila por fila
 * (no en bloque) para que la auditoría vea cada cambio.
 */
final class OrdenarMetodosPago
{
    public function ejecutar(int $tenantId, OrdenMetodosPagoDto $dto): void
    {
        DB::transaction(function () use ($tenantId, $dto): void {
            // Dos reordenamientos a la vez del mismo negocio se esperan uno al otro.
            Tenant::query()->whereKey($tenantId)->lockForUpdate()->firstOrFail();

            $posiciones = array_flip($dto->metodos);
            OrdenMetodoPago::query()->where('tenant_id', $tenantId)->get()
                ->each(function (OrdenMetodoPago $fila) use (&$posiciones): void {
                    $posicion = $posiciones[$fila->metodo_pago_id] ?? null;
                    if ($posicion === null) {
                        $fila->delete();

                        return;
                    }
                    $fila->update(['orden' => $posicion + 1]);
                    unset($posiciones[$fila->metodo_pago_id]);
                });

            foreach ($posiciones as $metodoId => $posicion) {
                OrdenMetodoPago::query()->create(['tenant_id' => $tenantId, 'metodo_pago_id' => $metodoId, 'orden' => $posicion + 1]);
            }
        });
    }
}
