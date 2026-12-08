<?php

declare(strict_types=1);

namespace App\Aplicacion\Inventario;

use App\Modules\Inventario\Exceptions\CostoNoDisponibleException;
use App\Modules\Inventario\Exceptions\ProductoEsServicioException;
use App\Modules\Inventario\Exceptions\TipoProductoNoCambiableException;
use App\Modules\Inventario\Models\Producto;
use App\Modules\Inventario\Models\ProductoVariante;
use App\Modules\Nucleo\Scopes\TenantScopeViaRelacion;
use Illuminate\Database\Eloquent\Collection;

final class VariantesDeServicio
{
    /**
     * @param  list<int>  $variantes
     * @return Collection<int, ProductoVariante>
     */
    public static function de(array $variantes, ?int $tenant = null): Collection
    {
        $consulta = $tenant === null ? ProductoVariante::query() : ProductoVariante::query()->withoutGlobalScope(TenantScopeViaRelacion::class)->where('tenant_id', $tenant);

        return $consulta->whereKey($variantes)
            ->whereHas('producto', fn ($producto) => $producto->where('tipo', 'servicio'))
            ->with('producto')->get()->keyBy(static fn (ProductoVariante $variante): int => $variante->id);
    }

    /** @param list<int> $variantes */
    public static function rechazar(array $variantes, ?int $tenant = null): void
    {
        $servicio = self::de($variantes, $tenant)->first();
        if ($servicio !== null) {
            throw new ProductoEsServicioException($servicio->id);
        }
    }

    /**
     * Retiene el tipo hasta el fin de la operación, después de bloquear las existencias
     * inventariables. Un cambio entre la selección y este bloqueo obliga a reintentar.
     *
     * @param  Collection<int, ProductoVariante>  $servicios
     */
    public static function confirmar(Collection $servicios): void
    {
        if ($servicios->isEmpty()) {
            return;
        }

        $productos = $servicios->pluck('producto_id')->unique()->values()->all();
        $actuales = Producto::sinTenant()->whereKey($productos)->orderBy('id')->sharedLock()->get();
        if ($actuales->count() !== count($productos) || $actuales->contains(fn (Producto $producto): bool => $producto->tipo !== 'servicio')) {
            throw new TipoProductoNoCambiableException('tipo_modificado');
        }
    }

    /**
     * @param  Collection<int, ProductoVariante>  $servicios
     * @return array<int, string>
     */
    public static function costos(Collection $servicios, int $sucursal): array
    {
        return $servicios->mapWithKeys(static function (ProductoVariante $variante) use ($sucursal): array {
            $costo = $variante->costo ?? $variante->producto?->getAttribute('precio_compra');
            if ($costo === null) {
                throw new CostoNoDisponibleException($variante->id, $sucursal);
            }

            return [$variante->id => (string) $costo];
        })->all();
    }
}
