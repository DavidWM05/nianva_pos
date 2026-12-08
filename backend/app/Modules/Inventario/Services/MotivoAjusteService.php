<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Services;

use App\Modules\Inventario\Models\MotivoAjuste;
use App\Modules\Nucleo\Support\Listado;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\Request;

/** D28: consultas y escrituras del catálogo de motivos de ajuste. */
class MotivoAjusteService
{
    /**
     * Listado uniforme (Listado::aplicar): maestro en «Solo activos», por nombre.
     *
     * @param  array{crear: bool, editar: bool, eliminar: bool}  $permisos
     * @return array{items: mixed, meta: array<string, mixed>}
     */
    public function listado(Request $request, array $permisos): array
    {
        return Listado::aplicar(
            $request,
            MotivoAjuste::query(),
            [
                'campos_ordenables' => ['nombre', 'created_at'],
                'orden_por_defecto' => 'nombre',
                'filtros' => ['nombre' => 'like', 'tipo' => '=', 'activo' => '='],
                'filtros_por_defecto' => ['activo' => true],
                'busqueda' => ['nombre'],
            ],
            $permisos,
        );
    }

    /** @return Collection<int, MotivoAjuste> Los activos, por nombre, para el selector del movimiento. */
    public function activos(): Collection
    {
        return MotivoAjuste::query()->where('activo', true)->orderBy('nombre')->get();
    }

    /** @param  array{nombre: string, tipo: 'ajuste'|'merma', activo?: bool}  $datos  Un motivo nuevo nace activo. */
    public function crear(int $tenantId, array $datos): MotivoAjuste
    {
        return MotivoAjuste::create([...$datos, 'tenant_id' => $tenantId, 'activo' => true]);
    }

    /** @param  array{nombre: string, tipo: 'ajuste'|'merma', activo?: bool}  $datos */
    public function actualizar(MotivoAjuste $motivo, array $datos): MotivoAjuste
    {
        $motivo->update($datos);

        return $motivo;
    }

    public function desactivar(MotivoAjuste $motivo): MotivoAjuste
    {
        $motivo->update(['activo' => false]);

        return $motivo;
    }
}
