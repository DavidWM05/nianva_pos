<?php

declare(strict_types=1);

namespace App\Aplicacion\Produccion;

use App\Modules\Inventario\Support\ReglasVariante;
use App\Modules\Produccion\Dtos\CrearRecetaDto;
use App\Modules\Produccion\Models\Receta;
use App\Modules\Produccion\Services\ProduccionService;
use App\Modules\Produccion\Support\ReglasInsumo;
use App\Modules\UnidadesMedida\Support\ReglasUnidadMedida;
use Illuminate\Support\Facades\DB;

final class CrearReceta
{
    public function __construct(private readonly ProduccionService $service) {}

    public function ejecutar(CrearRecetaDto $dto, int $tenantId): Receta
    {
        $operacion = function () use ($dto, $tenantId) {
            ReglasVariante::exigirActivas($tenantId, [$dto->varianteId]);
            ReglasInsumo::exigirActivos($tenantId, array_column($dto->ingredientes, 'insumoId'));
            ReglasUnidadMedida::exigirActivas($tenantId, array_column($dto->ingredientes, 'unidadMedidaId'));
            $datos = $dto->datos();
            $datos['tenant_id'] = $tenantId;

            return $this->service->crearReceta($datos);
        };

        return DB::transactionLevel() > 0 ? $operacion() : DB::transaction($operacion);
    }
}
