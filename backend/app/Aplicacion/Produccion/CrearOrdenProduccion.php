<?php

declare(strict_types=1);

namespace App\Aplicacion\Produccion;

use App\Aplicacion\Folios\Folios;
use App\Modules\Inventario\Support\ReglasVariante;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Produccion\Dtos\CrearOrdenProduccionDto;
use App\Modules\Produccion\Models\OrdenProduccion;
use App\Modules\Produccion\Services\ProduccionService;
use App\Modules\Produccion\Support\ReglasInsumo;
use App\Modules\UnidadesMedida\Support\ReglasUnidadMedida;
use Illuminate\Support\Facades\DB;

final class CrearOrdenProduccion
{
    public function __construct(private readonly ProduccionService $service, private readonly BloqueosProduccion $bloqueos) {}

    public function ejecutar(CrearOrdenProduccionDto $dto, Usuario $usuario): OrdenProduccion
    {
        $operacion = function () use ($dto, $usuario) {
            $receta = $this->bloqueos->receta($dto->recetaId);
            $datos = $dto->datos();
            $datos['tenant_id'] = (int) $usuario->getAttribute('tenant_id');
            $datos['sucursal_id'] = (int) $usuario->getAttribute('sucursal_id');
            $datos['usuario_id'] = $usuario->id;
            ReglasVariante::exigirActivas($datos['tenant_id'], [(int) $receta->getAttribute('variante_id')]);
            ReglasInsumo::exigirActivos($datos['tenant_id'], array_values($receta->ingredientes->map(fn ($ingrediente): int => (int) $ingrediente->getAttribute('insumo_id'))->all()));
            ReglasUnidadMedida::exigirActivas($datos['tenant_id'], array_values($receta->ingredientes->map(fn ($ingrediente): int => (int) $ingrediente->getAttribute('unidad_medida_id'))->all()));
            $lotes = $this->bloqueos->lotes($receta, $datos['sucursal_id']);

            return $this->service->crearOrdenConReceta($datos, $receta, $lotes, Folios::asignar($datos['tenant_id'], $datos['sucursal_id'], 'OP'));
        };

        return DB::transactionLevel() > 0 ? $operacion() : DB::transaction($operacion);
    }
}
