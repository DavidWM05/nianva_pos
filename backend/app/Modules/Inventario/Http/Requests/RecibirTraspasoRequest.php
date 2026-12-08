<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Http\Requests;

use App\Modules\Inventario\Dtos\LineasTraspaso;
use App\Modules\Inventario\Support\CantidadDeVariante;
use App\Modules\Inventario\Support\ReglasCantidad;
use App\Modules\Inventario\Support\ReglasVariante;
use App\Modules\Nucleo\Http\Requests\SolicitudNegocio;
use App\Modules\Nucleo\Support\Cantidad;

final class RecibirTraspasoRequest extends SolicitudNegocio
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'lineas' => ['required', 'array', 'min:1'],
            'lineas.*.variante_id' => ['required', 'integer', 'distinct', ReglasVariante::delTenant($this->tenantId())],
            'lineas.*.cantidad' => ['required', ...ReglasCantidad::decimal(permiteCero: true), new CantidadDeVariante($this->tenantId())],
        ];
    }

    public function toDto(): LineasTraspaso
    {
        $cantidades = [];
        foreach ($this->validated('lineas') as $linea) {
            $cantidades[(int) $linea['variante_id']] = Cantidad::numero($linea['cantidad']);
        }

        return new LineasTraspaso($cantidades);
    }
}
