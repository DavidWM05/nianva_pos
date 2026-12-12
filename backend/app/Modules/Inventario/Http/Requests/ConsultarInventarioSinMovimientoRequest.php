<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Http\Requests;

use App\Modules\Inventario\Dtos\ConsultarInventarioSinMovimientoDto;
use App\Modules\Nucleo\Http\Requests\SolicitudNegocio;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Support\ReglasTenant;
use App\Modules\Nucleo\Support\SucursalOperacion;

final class ConsultarInventarioSinMovimientoRequest extends SolicitudNegocio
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
            'dias' => ['sometimes', 'integer', 'between:1,365'],
        ];
    }

    public function toDto(): ConsultarInventarioSinMovimientoDto
    {
        $usuario = $this->user();
        abort_unless($usuario instanceof Usuario, 401);
        $datos = $this->validated();

        return new ConsultarInventarioSinMovimientoDto(
            (int) ($datos['page'] ?? 1),
            (int) ($datos['rows'] ?? 25),
            SucursalOperacion::paraFiltro($usuario, isset($datos['sucursal_id']) ? (int) $datos['sucursal_id'] : null),
            isset($datos['filtro_categoria']) ? (int) $datos['filtro_categoria'] : null,
            trim((string) ($datos['q'] ?? '')) ?: null,
            (int) ($datos['dias'] ?? 90),
        );
    }
}
