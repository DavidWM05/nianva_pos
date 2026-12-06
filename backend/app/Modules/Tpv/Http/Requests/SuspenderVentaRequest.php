<?php

declare(strict_types=1);

namespace App\Modules\Tpv\Http\Requests;

use App\Modules\Crm\Models\Cliente;
use App\Modules\Inventario\Support\PresentacionDeVariante;
use App\Modules\Inventario\Support\ReglasCantidad;
use App\Modules\Inventario\Support\ReglasVariante;
use App\Modules\Nucleo\Http\Requests\SolicitudNegocio;
use App\Modules\Nucleo\Support\ReglasTenant;
use App\Modules\Nucleo\Support\UlidPublico;
use App\Modules\Tpv\Dtos\SuspenderVentaDto;

final class SuspenderVentaRequest extends SolicitudNegocio
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        $tenantId = $this->tenantId();

        return [
            'cliente_id' => ['nullable', 'string', 'ulid', ReglasTenant::existeUlid('clientes', $tenantId)],
            'lista_precio_id' => ['nullable', 'integer', ReglasTenant::existe('listas_precio', $tenantId)],
            'etiqueta' => ['nullable', 'string', 'max:120'],
            'items' => ['required', 'array', 'list', 'min:1'],
            'items.*' => ['array:variante_id,presentacion_id,cantidad'],
            'items.*.presentacion_id' => ['nullable', 'integer', new PresentacionDeVariante($tenantId)],
            'items.*.variante_id' => ['required', 'integer', ReglasVariante::delTenant($tenantId)],
            'items.*.cantidad' => ['required', ...ReglasCantidad::paraVariante($tenantId)],
        ];
    }

    public function toDto(): SuspenderVentaDto
    {
        $datos = $this->validated();
        /** @var list<array{variante_id: int, presentacion_id?: int|null, cantidad: float|int|string}> $items */
        $items = $datos['items'];

        return new SuspenderVentaDto(
            isset($datos['cliente_id']) ? UlidPublico::idInterno('clientes', (string) $datos['cliente_id'])
                : (int) Cliente::query()->where('es_sistema', true)->firstOrFail()->getKey(),
            isset($datos['lista_precio_id']) ? (int) $datos['lista_precio_id'] : null,
            isset($datos['etiqueta']) ? (string) $datos['etiqueta'] : null,
            $items,
        );
    }
}
