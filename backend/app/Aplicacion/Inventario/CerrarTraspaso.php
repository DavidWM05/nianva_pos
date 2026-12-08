<?php

declare(strict_types=1);

namespace App\Aplicacion\Inventario;

use App\Modules\Inventario\Dtos\DatosLote;
use App\Modules\Inventario\Dtos\LineasTraspaso;
use App\Modules\Inventario\Exceptions\RecepcionExcedeEnvioException;
use App\Modules\Inventario\Exceptions\RecepcionLineasInvalidasException;
use App\Modules\Inventario\Exceptions\TraspasoNoCancelableException;
use App\Modules\Inventario\Exceptions\TraspasoNoRecibibleException;
use App\Modules\Inventario\Models\InventarioLote;
use App\Modules\Inventario\Models\Traspaso;
use App\Modules\Inventario\Services\InventarioService;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Support\Cantidad;
use App\Modules\Nucleo\Support\SucursalOperacion;
use Illuminate\Support\Facades\DB;
use LogicException;

final class CerrarTraspaso
{
    public function __construct(
        private readonly ConsultarTraspaso $consulta,
        private readonly BloquearExistenciasTraspaso $bloqueos,
        private readonly InventarioService $inventario,
    ) {}

    public function ejecutar(Usuario $usuario, string $ulid, ?LineasTraspaso $recepcion): Traspaso
    {
        $sucursal = SucursalOperacion::paraFiltro($usuario, null);
        $recibir = $recepcion !== null;

        return DB::transaction(function () use ($usuario, $ulid, $recepcion, $sucursal, $recibir): Traspaso {
            $traspaso = $this->consulta->bloquear($usuario, $ulid, $sucursal, $recibir);
            if ($traspaso->estado !== 'en_transito') {
                throw $recibir ? new TraspasoNoRecibibleException : new TraspasoNoCancelableException;
            }
            $lineas = $traspaso->lineas()->orderBy('variante_id')->lockForUpdate()->get()->keyBy('variante_id');
            $variantes = array_values($lineas->keys()->map(fn ($variante) => (int) $variante)->all());
            $cantidades = $recepcion === null ? $lineas->map(fn ($linea) => $linea->cantidad_enviada)->all() : $recepcion->cantidadesPorVariante;
            if (count($cantidades) !== count($variantes) || array_diff($variantes, array_keys($cantidades)) !== []) {
                throw new RecepcionLineasInvalidasException;
            }
            foreach ($lineas as $variante => $linea) {
                if ($cantidades[$variante] > $linea->cantidad_enviada) {
                    throw new RecepcionExcedeEnvioException;
                }
            }

            $origen = $traspaso->sucursal_origen_id;
            $destino = $traspaso->sucursal_destino_id;
            $entrada = $recibir ? $destino : $origen;
            [$stocks, $lotes] = $this->bloqueos->ejecutar($traspaso->tenant_id, $usuario->id, $origen, $destino, $variantes);
            $salidas = $this->consulta->salidas($traspaso, bloquear: true)->load('lote')->groupBy('variante_id');

            foreach ($lineas as $variante => $linea) {
                $cantidad = $cantidades[$variante];
                if ($recibir) {
                    $linea->update(['cantidad_recibida' => $cantidad]);
                }
                if ($cantidad === 0) {
                    continue;
                }

                $stock = $stocks[$entrada][$variante];
                $pendiente = $cantidad;
                foreach ($salidas->get($variante, collect()) as $salida) {
                    if ($pendiente <= 0) {
                        break;
                    }
                    $tramo = min($pendiente, $salida->cantidad);
                    $lote = null;
                    $original = $salida->lote;
                    if (isset($lotes[$entrada][$variante])) {
                        $lote = $this->inventario->agregarAlLote(
                            $stock, $traspaso->tenant_id, $lotes[$entrada][$variante], $tramo, $this->datosLote($original),
                        );
                    }
                    $this->inventario->registrarMovimientoConStock(
                        $stock, 'entrada', $tramo, 'traspaso', $usuario->id, $traspaso->getTable(), $traspaso->id,
                        costoUnitario: $linea->costo_unitario, lote: $lote,
                    );
                    $pendiente = Cantidad::restar($pendiente, $tramo);
                }
                if ($pendiente !== 0) {
                    throw new LogicException('La salida del traspaso no cubre su entrada.');
                }
            }

            $traspaso->update($recibir ? [
                'estado' => 'recibido', 'recibido_por' => $usuario->id, 'recibido_en' => now(),
            ] : [
                'estado' => 'cancelado', 'cancelado_por' => $usuario->id, 'cancelado_en' => now(),
            ]);

            return $this->consulta->detallar($traspaso);
        });
    }

    private function datosLote(?InventarioLote $lote): DatosLote
    {
        return new DatosLote($lote?->codigo, $lote?->fecha_caducidad, $lote?->caducidad_precision);
    }
}
