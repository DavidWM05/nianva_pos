<?php

declare(strict_types=1);

namespace App\Modules\Cotizaciones\Http\Requests;

use App\Modules\Cotizaciones\Dtos\CrearCotizacionDto;
use App\Modules\Cotizaciones\Support\ResolverPreciosCotizacion;
use App\Modules\Inventario\Support\ReglasCantidad;
use App\Modules\Inventario\Support\ReglasVariante;
use App\Modules\Nucleo\Http\Requests\SolicitudNegocio;
use App\Modules\Nucleo\Support\ReglasSucursal;
use App\Modules\Nucleo\Support\ReglasTenant;
use App\Modules\Nucleo\Support\SucursalOperacion;
use App\Modules\Nucleo\Support\UlidPublico;
use App\Modules\Precios\Support\ContextoPrecio;
use Carbon\CarbonImmutable;

class CrearCotizacionRequest extends SolicitudNegocio
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $tenantId = $this->tenantId();

        return [
            'lista_precio_id' => ['nullable', 'integer', ReglasTenant::existe('listas_precio', $tenantId)],
            'cliente_id' => ['nullable', 'string', 'ulid', ReglasTenant::existeUlid('clientes', $tenantId)],
            'sucursal_id' => ['nullable', 'integer', ReglasTenant::existe('sucursales', $tenantId)],
            'validez_dias' => ['nullable', 'integer', 'min:1', 'max:365'],
            'descuento' => ['nullable', 'numeric', 'decimal:0,2', 'min:0'],
            'uso_cfdi' => ['nullable', 'string', 'max:10'],
            'observaciones' => ['nullable', 'string', 'max:1000'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.variante_id' => ['required', 'integer', ReglasVariante::delTenant($tenantId)],
            'items.*.cantidad' => ['required', ...ReglasCantidad::paraVariante($tenantId)],
            'items.*.precio_unitario' => ['nullable', 'numeric', 'decimal:0,2', 'min:0'],
            'items.*.descuento' => ['nullable', 'numeric', 'decimal:0,2', 'min:0'],
        ];
    }

    public function toDto(): CrearCotizacionDto
    {
        $v = $this->validated();
        $usuario = $this->user();

        if ($usuario === null) {
            abort(401);
        }

        $sucursalId = SucursalOperacion::paraEscritura($usuario, isset($v['sucursal_id']) ? (int) $v['sucursal_id'] : null);
        if (isset($v['sucursal_id'])) {
            ReglasSucursal::exigirActiva($this->tenantId(), $sucursalId);
        }
        $precioManual = $usuario->tienePermiso('cotizaciones.precio_manual');

        $items = app(ResolverPreciosCotizacion::class)->resolver(
            (array) ($v['items'] ?? []),
            $precioManual,
            new ContextoPrecio((int) $this->tenantId(), $sucursalId, isset($v['cliente_id']) ? UlidPublico::idInterno('clientes', (string) $v['cliente_id']) : null, CarbonImmutable::now(), isset($v['lista_precio_id']) ? (int) $v['lista_precio_id'] : null),
        );

        return new CrearCotizacionDto(
            listaPrecioId: isset($v['lista_precio_id']) ? (int) $v['lista_precio_id'] : null,
            clienteId: isset($v['cliente_id']) ? UlidPublico::idInterno('clientes', (string) $v['cliente_id']) : null,
            sucursalId: $sucursalId,
            validezDias: (int) ($v['validez_dias'] ?? 15),
            descuento: (float) ($v['descuento'] ?? 0),
            usoCfdi: isset($v['uso_cfdi']) ? (string) $v['uso_cfdi'] : null,
            observaciones: isset($v['observaciones']) ? (string) $v['observaciones'] : null,
            items: $items,
        );
    }

    public function messages(): array
    {
        return ReglasCantidad::mensajes(['items.*.cantidad']);
    }
}
