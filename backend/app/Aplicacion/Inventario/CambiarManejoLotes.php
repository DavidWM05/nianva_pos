<?php

declare(strict_types=1);

namespace App\Aplicacion\Inventario;

use App\Modules\Inventario\Dtos\ProductoDto;
use App\Modules\Inventario\Exceptions\ProductoConExistenciaEnLotesException;
use App\Modules\Inventario\Models\InventarioStock;
use App\Modules\Inventario\Models\Producto;
use App\Modules\Inventario\Models\ProductoVariante;
use App\Modules\Inventario\Services\InventarioService;
use App\Modules\Nucleo\Support\Cantidad;
use Illuminate\Support\Facades\DB;

final class CambiarManejoLotes
{
    public function __construct(private readonly BloqueosLotes $bloqueos, private readonly InventarioService $inventario) {}

    public function ejecutar(Producto $producto, ProductoDto $dto): Producto
    {
        $datos = $dto->datosPresentes();
        if ($dto->manejaLotes === null) {
            $producto->update($datos);

            return $producto;
        }

        return DB::transaction(function () use ($producto, $dto, $datos): Producto {
            $tenantId = $producto->tenant_id;
            $stocks = InventarioStock::withoutGlobalScopes()
                ->whereIn('variante_id', ProductoVariante::withoutGlobalScopes()
                    ->select('id')->where('producto_id', $producto->getKey()))
                ->orderBy('variante_id')->orderBy('sucursal_id')->lockForUpdate()->get();
            $actual = Producto::sinTenant()->where('tenant_id', $tenantId)
                ->whereKey($producto->getKey())->lockForUpdate()->firstOrFail();

            if ((bool) $actual->getAttribute('maneja_lotes') !== $dto->manejaLotes) {
                foreach ($stocks as $stock) {
                    $cantidad = Cantidad::numero($stock->getAttribute('stock_actual'));
                    if ($cantidad === 0.0 || $cantidad === 0) {
                        continue;
                    }
                    if (! $dto->manejaLotes) {
                        throw new ProductoConExistenciaEnLotesException;
                    }
                    $lotes = $this->bloqueos->paraStock($stock, $tenantId);
                    $this->inventario->agregarAlLote($stock, $tenantId, $lotes, $cantidad);
                }
            }
            $actual->update($datos);

            return $actual;
        });
    }
}
