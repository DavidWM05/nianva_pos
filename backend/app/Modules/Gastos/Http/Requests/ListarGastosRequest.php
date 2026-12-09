<?php

namespace App\Modules\Gastos\Http\Requests;

use App\Modules\Gastos\Dtos\ListarGastosDto;
use App\Modules\Nucleo\Http\Requests\SolicitudNegocio;
use App\Modules\Nucleo\Support\ReglasTenant;
use App\Modules\Nucleo\Support\UlidPublico;
use App\Modules\Tpv\Support\ReglasCaja;

class ListarGastosRequest extends SolicitudNegocio
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            // DAT-08: la sesión de caja llega por su ulid publicado; toDto() la traduce al id.
            'filtro_estado' => ['nullable', 'in:activo,anulado'],
            'filtro_categoria_id' => ['nullable', 'integer', ReglasTenant::existe('gasto_categorias', $this->tenantId())],
            'filtro_usuario_id' => ['nullable', 'integer', ReglasTenant::existe('usuarios', $this->tenantId())],
            'caja_sesion_id' => ['nullable', 'string', 'ulid', ReglasCaja::delTenantPorUlid($this->tenantId())],
        ];
    }

    public function toDto(): ListarGastosDto
    {
        return new ListarGastosDto(
            cajaSesionId: $this->validated('caja_sesion_id') === null ? null : UlidPublico::idInterno('caja_sesiones', (string) $this->validated('caja_sesion_id')),
        );
    }
}
