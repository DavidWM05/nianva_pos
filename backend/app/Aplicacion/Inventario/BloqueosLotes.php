<?php

declare(strict_types=1);

namespace App\Aplicacion\Inventario;

use App\Modules\Configuracion\Models\ConfiguracionTenant;
use App\Modules\Inventario\Dtos\LotesBloqueados;
use App\Modules\Inventario\Exceptions\ProductoEsServicioException;
use App\Modules\Inventario\Models\InventarioLote;
use App\Modules\Inventario\Models\InventarioStock;
use App\Modules\Inventario\Models\Kardex;
use App\Modules\Inventario\Models\Producto;
use App\Modules\Nucleo\Support\Cantidad;
use Illuminate\Support\Facades\DB;
use LogicException;

final class BloqueosLotes
{
    public function productoDe(InventarioStock $stock): Producto
    {
        $this->exigirTransaccion();

        $producto = Producto::sinTenant()
            ->whereHas('variantes', fn ($consulta) => $consulta->whereKey($stock->getAttribute('variante_id')))
            ->sharedLock()->firstOrFail();
        if ($producto->tipo === 'servicio') {
            throw new ProductoEsServicioException((int) $stock->getAttribute('variante_id'));
        }

        return $producto;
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

    /** @param array<int, InventarioStock> $stocks */
    public function paraStocks(array $stocks, int $tenantId): LotesBloqueados
    {
        $lotes = [];
        foreach ($stocks as $varianteId => $stock) {
            if ($this->productoDe($stock)->maneja_lotes) {
                $lotes[$varianteId] = $this->paraStock($stock, $tenantId);
            }
        }
        $zona = $lotes === [] ? null : ConfiguracionTenant::sinTenant()
            ->where('tenant_id', $tenantId)->value('zona_horaria');

        return new LotesBloqueados($tenantId, today(is_string($zona) ? $zona : null)->toDateString(), $lotes);
    }

    /** @return list<int> */
    public function variantesConSalida(string $tabla, int $referenciaId, int $sucursalId): array
    {
        $this->exigirTransaccion();

        return array_values(Kardex::query()->where('referencia_tabla', $tabla)
            ->where('referencia_id', $referenciaId)->where('sucursal_id', $sucursalId)
            ->where('tipo', 'salida')->distinct()->pluck('variante_id')
            ->map(static fn ($variante): int => (int) $variante)->all());
    }

    /** @return array<int, list<array{lote_id: ?int, cantidad: int|float}>> */
    public function salidasDe(string $tabla, int $referenciaId, int $sucursalId): array
    {
        $this->exigirTransaccion();
        $movimientos = Kardex::query()->where('referencia_tabla', $tabla)
            ->where('referencia_id', $referenciaId)->where('sucursal_id', $sucursalId)
            ->where('tipo', 'salida')->orderBy('id')->lockForUpdate()->get();
        $salidas = [];
        foreach ($movimientos as $movimiento) {
            $loteId = $movimiento->getAttribute('lote_id');
            $salidas[(int) $movimiento->getAttribute('variante_id')][] = [
                'lote_id' => $loteId === null ? null : (int) $loteId,
                'cantidad' => Cantidad::numero($movimiento->getAttribute('cantidad')),
            ];
        }

        return $salidas;
    }

    private function exigirTransaccion(): void
    {
        if (DB::transactionLevel() === 0) {
            throw new LogicException('El bloqueo de lotes requiere una transacción activa.');
        }
    }
}
