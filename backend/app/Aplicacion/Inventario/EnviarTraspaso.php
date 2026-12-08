<?php

declare(strict_types=1);

namespace App\Aplicacion\Inventario;

use App\Aplicacion\Folios\Folios;
use App\Modules\Configuracion\Models\ConfiguracionTenant;
use App\Modules\Inventario\Dtos\NuevoTraspaso;
use App\Modules\Inventario\Exceptions\TraspasoMismaSucursalException;
use App\Modules\Inventario\Models\Traspaso;
use App\Modules\Inventario\Services\InventarioService;
use App\Modules\Nucleo\Exceptions\SucursalInactivaException;
use App\Modules\Nucleo\Models\Sucursal;
use Illuminate\Support\Facades\DB;

final class EnviarTraspaso
{
    public function __construct(
        private readonly BloquearExistenciasTraspaso $bloqueos,
        private readonly InventarioService $inventario,
        private readonly ConsultarTraspaso $consulta,
    ) {}

    public function ejecutar(NuevoTraspaso $dto): Traspaso
    {
        if ($dto->origen === $dto->destino) {
            throw new TraspasoMismaSucursalException;
        }

        return DB::transaction(function () use ($dto): Traspaso {
            $destino = Sucursal::sinTenant()->where('tenant_id', $dto->tenantId)->whereKey($dto->destino)->sharedLock()->firstOrFail();
            if (! $destino->getAttribute('activo')) {
                throw new SucursalInactivaException;
            }

            $cantidades = $dto->lineas->cantidadesPorVariante;
            ksort($cantidades, SORT_NUMERIC);
            VariantesDeServicio::rechazar(array_keys($cantidades), $dto->tenantId);
            [$stocks, $lotes] = $this->bloqueos->ejecutar($dto->tenantId, $dto->usuarioId, $dto->origen, $dto->destino, array_keys($cantidades));
            $configuracion = ConfiguracionTenant::actual();
            $hoy = today($configuracion?->zona_horaria)->toDateString();

            $traspaso = Traspaso::query()->create([
                'tenant_id' => $dto->tenantId,
                'sucursal_origen_id' => $dto->origen,
                'sucursal_destino_id' => $dto->destino,
                'folio' => Folios::asignar($dto->tenantId, $dto->origen, 'TR'),
                'estado' => 'en_transito',
                'enviado_por' => $dto->usuarioId,
                'enviado_en' => now(),
            ]);

            foreach ($cantidades as $variante => $cantidad) {
                $stock = $stocks[$dto->origen][$variante];
                $traspaso->lineas()->create([
                    'tenant_id' => $dto->tenantId,
                    'variante_id' => $variante,
                    'cantidad_enviada' => $cantidad,
                    'costo_unitario' => $stock->getAttribute('costo_promedio'),
                ]);

                if (isset($lotes[$dto->origen][$variante])) {
                    $this->inventario->salidaFefo(
                        $stock, $lotes[$dto->origen][$variante], $hoy, $cantidad, 'traspaso', $dto->usuarioId,
                        $traspaso->getTable(), $traspaso->id,
                    );
                } else {
                    $this->inventario->registrarMovimientoConStock(
                        $stock, 'salida', $cantidad, 'traspaso', $dto->usuarioId, $traspaso->getTable(), $traspaso->id,
                    );
                }
            }

            return $this->consulta->detallar($traspaso);
        });
    }
}
