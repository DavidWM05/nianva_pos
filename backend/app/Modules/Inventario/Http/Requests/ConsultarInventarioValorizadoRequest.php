<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Http\Requests;

use App\Modules\Inventario\Dtos\ConsultarInventarioValorizadoDto;
use App\Modules\Nucleo\Http\Requests\SolicitudNegocio;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Support\ReglasTenant;
use App\Modules\Nucleo\Support\SucursalOperacion;

final class ConsultarInventarioValorizadoRequest extends SolicitudNegocio
{
    /** @return array<string, list<mixed>> */
    public function rules(): array
    {
        return [
            'page' => ['sometimes', 'integer', 'min:1'],
            'rows' => ['sometimes', 'integer', 'between:1,100'],
            'sucursal_id' => ['nullable', 'integer', ReglasTenant::existe('sucursales', $this->tenantId())],
            'filtro_categoria' => ['nullable', 'integer', ReglasTenant::existe('categorias', $this->tenantId())],
            'q' => ['nullable', 'string', 'max:100'],
            'filtro_solo_con_valor' => ['nullable', 'boolean'],
        ];
    }

    public function toDto(): ConsultarInventarioValorizadoDto
    {
        $usuario = $this->user();
        abort_unless($usuario instanceof Usuario, 401);
        $datos = $this->validated();

        return new ConsultarInventarioValorizadoDto(
            (int) ($datos['page'] ?? 1),
            (int) ($datos['rows'] ?? 25),
            SucursalOperacion::paraFiltro($usuario, isset($datos['sucursal_id']) ? (int) $datos['sucursal_id'] : null),
            isset($datos['filtro_categoria']) ? (int) $datos['filtro_categoria'] : null,
            trim((string) ($datos['q'] ?? '')) ?: null,
            (bool) ($datos['filtro_solo_con_valor'] ?? false),
        );
    }
}
