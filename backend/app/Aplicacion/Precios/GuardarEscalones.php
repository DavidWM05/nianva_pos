<?php

declare(strict_types=1);

namespace App\Aplicacion\Precios;

use App\Modules\Inventario\Models\ProductoVariante;
use App\Modules\Nucleo\Services\TenantContext;
use App\Modules\Precios\Dtos\GuardarEscalonesDto;
use App\Modules\Precios\Models\PrecioEscalon;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;

final class GuardarEscalones
{
    /** @return Collection<int, PrecioEscalon> */
    public function ejecutar(ProductoVariante $variante, GuardarEscalonesDto $dto): Collection
    {
        return DB::transaction(function () use ($variante, $dto): Collection {
            ProductoVariante::query()->lockForUpdate()->findOrFail($variante->id);
            $tenantId = app(TenantContext::class)->id();
            abort_if($tenantId === null, 404);

            PrecioEscalon::query()->where('variante_id', $variante->id)->get()->each->delete();

            return new Collection(array_map(fn (array $escalon): PrecioEscalon => PrecioEscalon::query()->create([
                ...$escalon, 'tenant_id' => $tenantId, 'variante_id' => $variante->id,
            ]), $dto->escalones));
        });
    }
}
