<?php

declare(strict_types=1);

namespace App\Aplicacion\Inventario;

use App\Modules\Inventario\Models\InventarioLote;
use App\Modules\Inventario\Models\InventarioStock;

final class BloquearExistenciasTraspaso
{
    public function __construct(private readonly RegistrarMovimiento $movimientos, private readonly BloqueosLotes $bloqueos) {}

    /**
     * @param  list<int>  $variantes
     * @return array{array<int, array<int, InventarioStock>>, array<int, array<int, list<InventarioLote>>>}
     */
    public function ejecutar(int $tenant, int $usuario, int $origen, int $destino, array $variantes): array
    {
        $sucursales = [$origen, $destino];
        sort($sucursales, SORT_NUMERIC);
        sort($variantes, SORT_NUMERIC);
        $stocks = [];
        foreach ($sucursales as $sucursal) {
            foreach ($variantes as $variante) {
                $stocks[$sucursal][$variante] = $this->movimientos->bloquearStockDe($variante, $sucursal, $usuario);
            }
        }

        $manejaLotes = [];
        foreach ($variantes as $variante) {
            $manejaLotes[$variante] = $this->bloqueos->productoDe($stocks[$sucursales[0]][$variante])->maneja_lotes;
        }

        $lotes = [];
        foreach ($stocks as $sucursal => $porVariante) {
            foreach ($porVariante as $variante => $stock) {
                if ($manejaLotes[$variante]) {
                    $lotes[$sucursal][$variante] = $this->bloqueos->paraStock($stock, $tenant);
                }
            }
        }

        return [$stocks, $lotes];
    }
}
