<?php

declare(strict_types=1);

namespace App\Modules\Nucleo\Http\Requests;

use App\Modules\Nucleo\Dtos\OrdenMetodosPagoDto;
use App\Modules\Nucleo\Support\ReglasTenant;

/**
 * D27: la lista completa, en el orden del cobro. Admite los métodos globales y los del
 * negocio; los que no vienen quedan al final, por nombre.
 */
class OrdenarMetodosPagoRequest extends SolicitudNegocio
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'metodos' => ['required', 'array', 'list', 'min:1', 'max:100'],
            'metodos.*' => ['required', 'integer', 'distinct', ReglasTenant::existeGlobalODelTenant('metodos_pago', $this->tenantId())],
        ];
    }

    public function toDto(): OrdenMetodosPagoDto
    {
        /** @var list<int|string> $metodos */
        $metodos = $this->validated('metodos');

        return new OrdenMetodosPagoDto(array_map(intval(...), $metodos));
    }
}
