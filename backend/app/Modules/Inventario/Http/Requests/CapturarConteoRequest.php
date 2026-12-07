<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Http\Requests;

use App\Modules\Inventario\Dtos\CapturaConteo;
use App\Modules\Inventario\Dtos\LineaCapturada;
use App\Modules\Inventario\Support\ReglasCantidad;
use App\Modules\Inventario\Support\ReglasVariante;
use App\Modules\Nucleo\Http\Requests\SolicitudNegocio;
use App\Modules\Nucleo\Support\Cantidad;

final class CapturarConteoRequest extends SolicitudNegocio
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'modo' => ['required', 'in:sumar,reemplazar'],
            'lineas' => ['required', 'array', 'min:1'],
            'lineas.*.variante_id' => ['required', 'integer', ReglasVariante::delTenant($this->tenantId())],
            'lineas.*.contado' => ['required', ...ReglasCantidad::decimal(permiteCero: true)],
            'lineas.*.lote_id' => ['nullable', 'ulid'],
            'lineas.*.lote_codigo' => ['nullable', 'string', 'max:60'],
            'lineas.*.fecha_caducidad' => ['nullable', 'date_format:Y-m-d,Y-m'],
        ];
    }

    public function toDto(): CapturaConteo
    {
        $datos = $this->validated();

        return new CapturaConteo($datos['modo'] === 'sumar', array_values(array_map(
            fn (array $linea) => new LineaCapturada(
                (int) $linea['variante_id'],
                Cantidad::numero($linea['contado']),
                $linea['lote_id'] ?? null,
                $linea['lote_codigo'] ?? null,
                $linea['fecha_caducidad'] ?? null,
            ),
            $datos['lineas'],
        )));
    }
}
