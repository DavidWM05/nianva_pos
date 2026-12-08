<?php

declare(strict_types=1);

namespace App\Aplicacion\Inventario;

use App\Modules\Apartados\Models\Apartado;
use App\Modules\Inventario\Dtos\ProductoDto;
use App\Modules\Inventario\Exceptions\TipoProductoNoCambiableException;
use App\Modules\Inventario\Models\InventarioLote;
use App\Modules\Inventario\Models\InventarioStock;
use App\Modules\Inventario\Models\Producto;
use App\Modules\Inventario\Models\ProductoVariante;
use App\Modules\Inventario\Models\TraspasoLinea;
use App\Modules\Nucleo\Support\Cantidad;
use Illuminate\Support\Facades\DB;

final class CambiarTipoProducto
{
    public function __construct(private readonly CambiarManejoLotes $manejoLotes) {}

    public function ejecutar(Producto $producto, ProductoDto $dto): Producto
    {
        if ($dto->tipo === null) {
            return $this->manejoLotes->ejecutar($producto, $dto);
        }

        return DB::transaction(function () use ($producto, $dto): Producto {
            $tenant = $producto->tenant_id;
            $variantes = ProductoVariante::withoutGlobalScopes()
                ->select('id')->where('producto_id', $producto->getKey());
            $stocks = InventarioStock::withoutGlobalScopes()->whereIn('variante_id', $variantes)
                ->orderBy('sucursal_id')->orderBy('variante_id')->lockForUpdate()->get();
            $actual = Producto::sinTenant()->where('tenant_id', $tenant)
                ->whereKey($producto->getKey())->lockForUpdate()->firstOrFail();

            if ($dto->tipo === $actual->tipo) {
                return $this->manejoLotes->ejecutar($actual, $dto);
            }

            $apartados = Apartado::withoutGlobalScopes()
                ->join('apartado_detalles', 'apartado_detalles.apartado_id', '=', 'apartados.id')
                ->where('apartados.tenant_id', $tenant)
                ->whereNotIn('apartados.estado', ['completado', 'cancelado'])
                ->whereIn('apartado_detalles.variante_id', $variantes)
                ->distinct()->count('apartados.id');
            if ($apartados > 0) {
                throw new TipoProductoNoCambiableException('apartados_activos', $apartados);
            }

            if ($dto->tipo === 'servicio') {
                if ($stocks->contains(fn (InventarioStock $stock): bool => Cantidad::numero($stock->getAttribute('stock_actual')) != 0)) {
                    throw new TipoProductoNoCambiableException('existencia');
                }
                if (InventarioLote::sinTenant()->where('tenant_id', $tenant)->whereIn('variante_id', $variantes)->exists()) {
                    throw new TipoProductoNoCambiableException('lotes');
                }
                if (TraspasoLinea::sinTenant()
                    ->join('traspasos', 'traspasos.id', '=', 'traspaso_lineas.traspaso_id')
                    ->where('traspaso_lineas.tenant_id', $tenant)->where('traspasos.estado', 'en_transito')
                    ->whereIn('variante_id', $variantes)->exists()) {
                    throw new TipoProductoNoCambiableException('traspasos_en_transito');
                }
            }

            $actualizado = $this->manejoLotes->ejecutar($actual, $dto);
            if ($actualizado->tipo === 'servicio' && $actualizado->maneja_lotes) {
                $actualizado->update(['maneja_lotes' => false]);
            }

            return $actualizado;
        });
    }
}
