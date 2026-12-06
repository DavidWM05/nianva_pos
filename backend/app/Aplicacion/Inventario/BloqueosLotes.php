<?php

declare(strict_types=1);

namespace App\Aplicacion\Inventario;

use App\Modules\Inventario\Models\InventarioLote;
use App\Modules\Inventario\Models\InventarioStock;
use App\Modules\Inventario\Models\Producto;
use Illuminate\Support\Facades\DB;
use LogicException;

final class BloqueosLotes
{
    public function productoDe(InventarioStock $stock): Producto
    {
        $this->exigirTransaccion();

        return Producto::sinTenant()
            ->whereHas('variantes', fn ($consulta) => $consulta->whereKey($stock->getAttribute('variante_id')))
            ->sharedLock()->firstOrFail();
    }

    /**
     * El llamador ya bloqueó el stock. Con varias variantes, bloquea los stocks
     * en orden de variante y sucursal, y recorre los lotes en ese mismo orden.
     *
     * @return list<InventarioLote>
     */
    public function paraStock(InventarioStock $stock, int $tenantId): array
    {
        $this->exigirTransaccion();

        return array_values(InventarioLote::sinTenant()
            ->where('tenant_id', $tenantId)
            ->where('sucursal_id', $stock->getAttribute('sucursal_id'))
            ->where('variante_id', $stock->getAttribute('variante_id'))
            ->orderByRaw('fecha_caducidad IS NULL')
            ->orderBy('fecha_caducidad')
            ->orderBy('id')
            ->lockForUpdate()
            ->get()->all());
    }
    private function exigirTransaccion(): void
    {
        if (DB::transactionLevel() === 0) {
            throw new LogicException('El bloqueo de lotes requiere una transacción activa.');
        }
    }
}
