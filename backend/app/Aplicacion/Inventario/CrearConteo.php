<?php

declare(strict_types=1);

namespace App\Aplicacion\Inventario;

use App\Aplicacion\Folios\Folios;
use App\Modules\Inventario\Dtos\NuevoConteo;
use App\Modules\Inventario\Models\ConteoInventario;
use Illuminate\Support\Facades\DB;

final class CrearConteo
{
    public function ejecutar(NuevoConteo $dto): ConteoInventario
    {
        return DB::transaction(fn () => ConteoInventario::query()->create([
            'tenant_id' => $dto->tenantId,
            'sucursal_id' => $dto->sucursalId,
            'creado_por' => $dto->usuarioId,
            'alcance' => $dto->alcance,
            'seleccion' => $dto->seleccion,
            'ciego' => $dto->ciego,
            'estado' => 'borrador',
            'folio' => Folios::asignar($dto->tenantId, $dto->sucursalId, 'IF'),
        ])->refresh()->load('lineas'));
    }
}
