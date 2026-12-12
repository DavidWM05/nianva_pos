<?php

declare(strict_types=1);

namespace App\Aplicacion\Inventario;

use App\Modules\Inventario\Dtos\AsignarStockMinimoDto;
use App\Modules\Inventario\Models\InventarioStock;
use App\Modules\Inventario\Services\InventarioService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;

final readonly class AsignarStockMinimo
{
    public function __construct(private InventarioService $inventario) {}

    /** @return array{actualizadas: int, omitidas: int} */
    public function ejecutar(AsignarStockMinimoDto $datos): array
    {
        return DB::transaction(function () use ($datos): array {
            $base = InventarioStock::query()->where('sucursal_id', $datos->sucursalId)
                ->when($datos->varianteIds !== null, fn (Builder $q) => $q->whereIn('variante_id', $datos->varianteIds ?? []))
                ->when($datos->varianteIds === null, function (Builder $q) use ($datos): void {
                    $q->whereHas('variante', fn (Builder $v) => $v->whereHas('producto', fn (Builder $p) => $p->where('tipo', 'inventariable')
                        ->when($datos->categoriaId !== null, fn (Builder $c) => $c->where('categoria_id', $datos->categoriaId))
                        ->when($datos->texto !== null, fn (Builder $c) => $c->where('nombre', 'like', '%'.$datos->texto.'%'))));
                });
            $omitidas = (clone $base)->whereHas('variante', fn (Builder $v) => $v->whereHas('producto', fn (Builder $p) => $p->where('tipo', 'servicio')))->count();
            $stocks = (clone $base)->whereHas('variante', fn (Builder $v) => $v->whereHas('producto', fn (Builder $p) => $p->where('tipo', 'inventariable')))->get();
            foreach ($stocks as $stock) {
                $this->inventario->definirStockMinimo($stock, (float) $datos->stockMinimo);
            }

            return ['actualizadas' => $stocks->count(), 'omitidas' => $omitidas];
        });
    }
}
