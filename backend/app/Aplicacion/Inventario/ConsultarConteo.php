<?php

declare(strict_types=1);

namespace App\Aplicacion\Inventario;

use App\Modules\Inventario\Exceptions\ConteoNoEditableException;
use App\Modules\Inventario\Models\ConteoInventario;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Support\SucursalOperacion;
use Illuminate\Database\Eloquent\Builder;

final class ConsultarConteo
{
    /** @return Builder<ConteoInventario> */
    public function consulta(Usuario $usuario, ?int $sucursal): Builder
    {
        return ConteoInventario::query()
            ->where('tenant_id', $usuario->getAttribute('tenant_id'))
            ->when($sucursal !== null, fn (Builder $q) => $q->where('sucursal_id', $sucursal));
    }

    public function ejecutar(Usuario $usuario, string $ulid): ConteoInventario
    {
        return $this->consulta($usuario, SucursalOperacion::paraFiltro($usuario, null))
            ->where('ulid', $ulid)->with('lineas')->firstOrFail();
    }

    public function bloquearBorrador(Usuario $usuario, string $ulid, ?int $sucursal): ConteoInventario
    {
        $conteo = $this->consulta($usuario, $sucursal)->where('ulid', $ulid)->lockForUpdate()->firstOrFail();
        if ($conteo->estado !== 'borrador') {
            throw new ConteoNoEditableException($conteo->estado);
        }

        return $conteo;
    }
}
