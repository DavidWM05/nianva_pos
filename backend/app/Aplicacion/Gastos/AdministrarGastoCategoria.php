<?php

declare(strict_types=1);

namespace App\Aplicacion\Gastos;

use App\Modules\Gastos\Dtos\GuardarGastoCategoriaDto;
use App\Modules\Gastos\Exceptions\CategoriaGastoProtegidaException;
use App\Modules\Gastos\Models\Gasto;
use App\Modules\Gastos\Models\GastoCategoria;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;

final class AdministrarGastoCategoria
{
    /** @return Builder<GastoCategoria> */
    public function consulta(): Builder
    {
        return GastoCategoria::query();
    }

    /** @return Collection<int, GastoCategoria> */
    public function opciones(): Collection
    {
        return $this->consulta()->where('activo', true)->orderBy('orden')->orderBy('nombre')->get();
    }

    public function crear(int $tenant, GuardarGastoCategoriaDto $dto): GastoCategoria
    {
        return GastoCategoria::query()->create($dto->atributos() + ['tenant_id' => $tenant]);
    }

    public function actualizar(GastoCategoria $referencia, GuardarGastoCategoriaDto $dto): GastoCategoria
    {
        return DB::transaction(function () use ($referencia, $dto): GastoCategoria {
            $categoria = GastoCategoria::query()->lockForUpdate()->findOrFail($referencia->id);
            if ($categoria->es_sistema && (! $dto->activo || $dto->nombre !== $categoria->nombre)) {
                throw new CategoriaGastoProtegidaException;
            }
            $categoria->update($dto->atributos());

            return $categoria;
        });
    }

    public function eliminar(GastoCategoria $referencia): void
    {

        DB::transaction(function () use ($referencia): void {
            $categoria = GastoCategoria::query()->lockForUpdate()->findOrFail($referencia->id);
            if ($categoria->es_sistema || Gasto::sinTenant()->where('categoria_id', $categoria->id)->exists()) {
                throw new CategoriaGastoProtegidaException;
            }
            $categoria->delete();
        });
    }
}
