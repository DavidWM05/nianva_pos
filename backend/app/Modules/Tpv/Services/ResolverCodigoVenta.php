<?php

declare(strict_types=1);

namespace App\Modules\Tpv\Services;

use App\Modules\Configuracion\Models\ConfiguracionTenant;
use App\Modules\Inventario\Models\InventarioStock;
use App\Modules\Inventario\Models\Presentacion;
use App\Modules\Inventario\Models\Producto;
use App\Modules\Inventario\Models\ProductoVariante;
use App\Modules\Nucleo\Scopes\TenantScope;
use App\Modules\Nucleo\Scopes\TenantScopeViaRelacion;
use App\Modules\Nucleo\Support\Cantidad;
use App\Modules\Precios\Services\PricingService;
use App\Modules\Precios\Support\Carrito;
use App\Modules\Precios\Support\ContextoPrecio;
use App\Modules\Precios\Support\LineaCarrito;
use App\Modules\Tpv\Dtos\BuscarCodigoDto;
use App\Modules\Tpv\Dtos\CodigoVentaDto;
use App\Modules\Tpv\Exceptions\EtiquetaBasculaInvalidaException;
use App\Modules\Tpv\Support\EtiquetaBascula;
use Carbon\CarbonImmutable;

final class ResolverCodigoVenta
{
    public function __construct(private readonly PricingService $precios) {}

    public function resolver(BuscarCodigoDto $dto): CodigoVentaDto
    {
        $p = Presentacion::query()->withoutGlobalScope(TenantScope::class)->where('tenant_id', $dto->tenantId)->where('codigo_barras', $dto->codigo)->first();
        $q = ProductoVariante::query()->withoutGlobalScope(TenantScopeViaRelacion::class)->where('tenant_id', $dto->tenantId)->where('activo', true);
        $etiqueta = null;
        if ($p !== null) {
            $v = $q->whereKey($p->getAttribute('variante_id'))->firstOrFail();
        } else {
            // D22: el código exacto gana; solo si no existe se lee como etiqueta de báscula.
            $v = (clone $q)->where('codigo_barras', $dto->codigo)->first();
            if ($v === null) {
                $etiqueta = EtiquetaBascula::leer($dto->codigo, ConfiguracionTenant::sinTenant()->where('tenant_id', $dto->tenantId)->firstOrFail());
                $v = $etiqueta === null
                    ? $q->where('codigo_barras', $dto->codigo)->firstOrFail()
                    : ($q->where('plu', $etiqueta->plu)->first() ?? throw new EtiquetaBasculaInvalidaException('plu', $etiqueta->plu));
            }
        }
        $producto = Producto::query()->withoutGlobalScope(TenantScope::class)->where('tenant_id', $dto->tenantId)->whereKey($v->getAttribute('producto_id'))->where('activo', true)->first();
        if ($producto === null) {
            if ($etiqueta !== null) {
                throw new EtiquetaBasculaInvalidaException('plu', $etiqueta->plu);
            }
            abort(404);
        }
        $esServicio = $producto->tipo === 'servicio';
        if ($esServicio && $p !== null) {
            abort(404);
        }

        $stock = $esServicio || $dto->sucursalId === null ? null : InventarioStock::query()->withoutGlobalScope(TenantScopeViaRelacion::class)->where('variante_id', $v->getKey())->where('sucursal_id', $dto->sucursalId)->value('stock_actual');
        $cantidad = $etiqueta === null ? null : Cantidad::cadena(Cantidad::desdeMilesimas($etiqueta->milesimas($this->precioEnCentavos($etiqueta, (int) $v->getKey(), $dto))));

        return new CodigoVentaDto((int) $v->getKey(), (string) $producto->getAttribute('nombre'), $p === null ? null : (int) $p->getKey(), $p?->getAttribute('nombre'), $p === null ? '1.000' : (string) $p->getAttribute('factor'), $esServicio ? null : Cantidad::cadena($stock ?? 0), $cantidad);
    }

    /** El precio por unidad que cobra la venta sin cliente; solo hace falta para el importe. */
    private function precioEnCentavos(EtiquetaBascula $etiqueta, int $varianteId, BuscarCodigoDto $dto): int
    {
        if ($etiqueta->tipoValor === 'peso') {
            return 1;
        }
        $linea = $this->precios->cotizar(new Carrito([new LineaCarrito($varianteId, 1)]), new ContextoPrecio($dto->tenantId, $dto->sucursalId, null, CarbonImmutable::now()))->lineas[0];
        $centavos = (int) round($linea->precioBase * 100);
        if ($centavos <= 0) {
            throw new EtiquetaBasculaInvalidaException('precio', $etiqueta->plu);
        }

        return $centavos;
    }
}
