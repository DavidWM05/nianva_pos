<?php

declare(strict_types=1);

namespace App\Aplicacion\Inventario;

use App\Modules\Inventario\Models\ConteoInventario;
use App\Modules\Inventario\Models\InventarioLote;
use App\Modules\Inventario\Models\InventarioStock;
use App\Modules\Inventario\Models\Producto;

final class BloquearExistenciasConteo
{
    public function __construct(private readonly RegistrarMovimiento $movimientos, private readonly BloqueosLotes $lotes) {}

    /**
     * @param  list<int>  $variantes
     * @return array{array<int, InventarioStock>, array<int, Producto>, array<int, list<InventarioLote>>}
     */
    public function ejecutar(ConteoInventario $conteo, array $variantes, int $usuarioId): array
    {
        $variantes = array_unique($variantes);
        sort($variantes, SORT_NUMERIC);
        VariantesDeServicio::rechazar($variantes, (int) $conteo->tenant_id);
        $stocks = [];
        foreach ($variantes as $variante) {
            $stocks[$variante] = $this->movimientos->bloquearStockDe($variante, (int) $conteo->sucursal_id, $usuarioId);
        }

        $productos = [];
        foreach ($stocks as $variante => $stock) {
            $productos[$variante] = $this->lotes->productoDe($stock);
        }

        $lotes = [];
        foreach ($stocks as $variante => $stock) {
            $lotes[$variante] = $productos[$variante]->maneja_lotes
                ? $this->lotes->paraStock($stock, (int) $conteo->tenant_id)
                : [];
        }

        return [$stocks, $productos, $lotes];
    }
}
