<?php

declare(strict_types=1);

namespace App\Modules\Cotizaciones\Support;

use App\Modules\Cotizaciones\Dtos\LineaCotizacionDto;
use App\Modules\Inventario\Models\ProductoVariante;
use App\Modules\Nucleo\Support\Cantidad;
use App\Modules\Precios\Services\PricingService;
use App\Modules\Precios\Support\Carrito;
use App\Modules\Precios\Support\ContextoPrecio;
use App\Modules\Precios\Support\FotoDePrecio;
use App\Modules\Precios\Support\LineaCarrito;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Validation\ValidationException;

/**
 * Resuelve el precio y el descuento de cada linea de una cotizacion.
 *
 * El precio normal sale de PricingService (la misma autoridad que usa una
 * venta). El precio/descuento que manda el cliente solo se respeta cuando
 * tiene cotizaciones.precio_manual; si no, se ignora aunque venga.
 */
final class ResolverPreciosCotizacion
{
    public function __construct(private readonly PricingService $pricingService) {}

    /**
     * @param  array<int|string, mixed>  $items
     * @return list<LineaCotizacionDto>
     */
    public function resolver(array $items, bool $precioManual, ?ContextoPrecio $contexto = null): array
    {
        $lineas = [];
        $grupos = [];
        $entradas = [];

        foreach ($items as $item) {
            if (! is_array($item)) {
                throw ValidationException::withMessages([
                    'items' => ['Cada linea debe ser un objeto valido.'],
                ]);
            }

            try {
                $variante = ProductoVariante::sinTenant()
                    ->with('producto')
                    ->findOrFail((int) $item['variante_id']);

                if (! $variante instanceof ProductoVariante) {
                    throw new ModelNotFoundException;
                }
            } catch (ModelNotFoundException) {
                throw ValidationException::withMessages([
                    'items' => ['La variante seleccionada no existe.'],
                ]);
            }

            $cantidad = Cantidad::numero($item['cantidad']);
            $tenantId = $contexto->tenantId ?? (int) $variante->producto?->getAttribute('tenant_id');
            $grupos[$tenantId][] = new LineaCarrito($variante->id, $cantidad);
            $entradas[] = [$tenantId, count($grupos[$tenantId]) - 1, $item, $variante->id, $cantidad];
        }

        $precios = [];
        foreach ($grupos as $tenantId => $carrito) {
            $precios[$tenantId] = $this->pricingService->cotizar(new Carrito($carrito), $contexto
                ?? new ContextoPrecio($tenantId, null, null, CarbonImmutable::now()))->lineas;
        }

        foreach ($entradas as [$tenantId, $indice, $item, $varianteId, $cantidad]) {
            $sugerido = $precios[$tenantId][$indice];

            $precio = $precioManual && isset($item['precio_unitario'])
                ? round((float) $item['precio_unitario'], 2)
                : $sugerido->precioBase;

            $descuento = $precioManual && isset($item['descuento'])
                ? round((float) $item['descuento'], 2)
                : $sugerido->descuento;

            // DAT-03: con precio o descuento manual la línea no lleva regla; la lista es la que
            // aplicó al precio sugerido, si aplicó.
            $manual = $precioManual && (isset($item['precio_unitario']) || isset($item['descuento']));
            $foto = FotoDePrecio::de($sugerido);

            $lineas[] = new LineaCotizacionDto(
                varianteId: $varianteId,
                cantidad: $cantidad,
                precioUnitario: $precio,
                descuento: $descuento,
                listaPrecioId: $foto['lista_precio_id'],
                listaPrecioNombre: $foto['lista_precio_nombre'],
                reglaPrecioId: $manual ? null : $foto['regla_precio_id'],
                reglaNombre: $manual ? null : $foto['regla_nombre'],
                reglas: $manual ? [] : $foto['reglas'],
                mayoreoDesde: $precioManual && isset($item['precio_unitario']) ? null : $foto['mayoreo_desde'],
            );
        }

        return $lineas;
    }
}
