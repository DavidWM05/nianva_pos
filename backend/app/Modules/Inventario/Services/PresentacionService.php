<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Services;

use App\Modules\Inventario\Dtos\GuardarPresentacionDto;
use App\Modules\Inventario\Exceptions\ProductoEsServicioException;
use App\Modules\Inventario\Models\Presentacion;
use App\Modules\Inventario\Models\Producto;
use App\Modules\Inventario\Models\ProductoVariante;
use Illuminate\Database\Eloquent\Collection;

final class PresentacionService
{
    /** @return Collection<int,Presentacion> */
    public function listar(ProductoVariante $variante): Collection
    {
        $producto = Producto::query()->findOrFail((int) $variante->getAttribute('producto_id'));
        if ($producto->tipo === 'servicio') {
            return new Collection;
        }

        $presentaciones = Presentacion::query()->where('variante_id', $variante->id)->orderBy('nombre')->get();
        foreach ($presentaciones as $presentacion) {
            $presentacion->setAttribute('precio_con_iva', $presentacion->precioDeCatalogo($variante, $producto));
        }

        return $presentaciones;
    }

    public function crear(ProductoVariante $variante, GuardarPresentacionDto $dto): Presentacion
    {
        $this->exigirInventariable($variante);

        return Presentacion::create(['tenant_id' => $variante->getAttribute('tenant_id'), 'variante_id' => $variante->id, ...$dto->datos()])->refresh();
    }

    public function propia(ProductoVariante $variante, Presentacion $presentacion): Presentacion
    {
        return Presentacion::query()->where('variante_id', $variante->id)->whereKey($presentacion->id)->firstOrFail();
    }

    public function actualizar(ProductoVariante $variante, Presentacion $presentacion, GuardarPresentacionDto $dto): Presentacion
    {
        $this->exigirInventariable($variante);
        $p = $this->propia($variante, $presentacion);
        $p->update($dto->datos());

        return $p;
    }

    public function eliminar(ProductoVariante $variante, Presentacion $presentacion): void
    {
        $this->propia($variante, $presentacion)->delete();
    }

    private function exigirInventariable(ProductoVariante $variante): void
    {
        if ($variante->producto()->where('tipo', 'servicio')->exists()) {
            throw new ProductoEsServicioException($variante->id);
        }
    }
}
