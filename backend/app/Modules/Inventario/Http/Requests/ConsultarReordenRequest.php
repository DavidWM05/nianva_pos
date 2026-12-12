<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Http\Requests;

use App\Modules\Inventario\Dtos\ConsultarReordenDto;
use App\Modules\Nucleo\Http\Requests\SolicitudNegocio;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Support\ReglasTenant;
use App\Modules\Nucleo\Support\SucursalOperacion;

final class ConsultarReordenRequest extends SolicitudNegocio
{
    /** @return array<string, list<mixed>> */
    public function rules(): array
    {
        return ['page' => ['sometimes', 'integer', 'min:1'], 'rows' => ['sometimes', 'integer', 'between:1,100'], 'sucursal_id' => ['nullable', 'integer', ReglasTenant::existe('sucursales', $this->tenantId())], 'filtro_categoria' => ['nullable', 'integer', ReglasTenant::existe('categorias', $this->tenantId())], 'filtro_proveedor' => ['nullable', 'integer', ReglasTenant::existe('proveedores', $this->tenantId())], 'q' => ['nullable', 'string', 'max:100']];
    }

    public function toDto(): ConsultarReordenDto
    {
        $usuario = $this->user();
        abort_unless($usuario instanceof Usuario, 401);
        $d = $this->validated();

        return new ConsultarReordenDto((int) ($d['page'] ?? 1), (int) ($d['rows'] ?? 25), SucursalOperacion::paraFiltro($usuario, isset($d['sucursal_id']) ? (int) $d['sucursal_id'] : null), isset($d['filtro_categoria']) ? (int) $d['filtro_categoria'] : null, isset($d['filtro_proveedor']) ? (int) $d['filtro_proveedor'] : null, trim((string) ($d['q'] ?? '')) ?: null);
    }
}
