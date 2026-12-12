<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Http\Requests;

use App\Modules\Inventario\Dtos\AsignarStockMinimoDto;
use App\Modules\Nucleo\Http\Requests\SolicitudNegocio;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Support\ReglasTenant;
use App\Modules\Nucleo\Support\SucursalOperacion;
use Illuminate\Validation\ValidationException;

final class AsignarStockMinimoRequest extends SolicitudNegocio
{
    /** @return array<string, list<mixed>> */
    public function rules(): array
    {
        return ['sucursal_id' => ['required', 'integer', ReglasTenant::existe('sucursales', $this->tenantId())], 'stock_minimo' => ['required', 'numeric', 'decimal:0,3', 'min:0'], 'variante_ids' => ['required_without:filtro', 'array', 'max:500'], 'variante_ids.*' => ['integer', 'distinct'], 'filtro' => ['required_without:variante_ids', 'array'], 'filtro.categoria' => ['nullable', 'integer', ReglasTenant::existe('categorias', $this->tenantId())], 'filtro.q' => ['nullable', 'string', 'max:100']];
    }

    public function toDto(): AsignarStockMinimoDto
    {
        $usuario = $this->user();
        abort_unless($usuario instanceof Usuario, 401);
        $d = $this->validated();
        $ids = isset($d['variante_ids']) ? array_values(array_map('intval', $d['variante_ids'])) : null;
        $categoria = isset($d['filtro']['categoria']) ? (int) $d['filtro']['categoria'] : null;
        $texto = trim((string) ($d['filtro']['q'] ?? '')) ?: null;
        if ($ids === null && $categoria === null && $texto === null) {
            throw ValidationException::withMessages(['filtro' => 'Indica al menos una categoria o un texto.']);
        }

        return new AsignarStockMinimoDto(SucursalOperacion::paraEscritura($usuario, (int) $d['sucursal_id']), (string) $d['stock_minimo'], $ids, $categoria, $texto);
    }
}
