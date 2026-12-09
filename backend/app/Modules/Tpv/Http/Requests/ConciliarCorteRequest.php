<?php

declare(strict_types=1);

namespace App\Modules\Tpv\Http\Requests;

use App\Modules\Nucleo\Http\Requests\SolicitudNegocio;
use App\Modules\Nucleo\Support\ReglasTenant;
use App\Modules\Tpv\Dtos\ConciliarCorteDto;

final class ConciliarCorteRequest extends SolicitudNegocio
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'metodo_pago_id' => ['required', 'integer', ReglasTenant::existeGlobalODelTenant('metodos_pago', $this->tenantId())],
            'monto' => ['required', 'numeric', 'decimal:0,2', 'min:0', 'max:9999999999.99'],
            'nota' => ['nullable', 'string', 'max:500'],
        ];
    }

    public function toDto(): ConciliarCorteDto
    {
        return new ConciliarCorteDto(
            (int) $this->validated('metodo_pago_id'), (string) $this->validated('monto'), $this->validated('nota'),
        );
    }
}
