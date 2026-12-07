<?php

declare(strict_types=1);

namespace App\Aplicacion\Inventario;

use App\Modules\Inventario\Dtos\DatosLote;
use App\Modules\Inventario\Exceptions\LineaFueraDeConteoException;
use App\Modules\Inventario\Models\ConteoInventario;
use App\Modules\Inventario\Models\InventarioLote;
use App\Modules\Inventario\Services\InventarioService;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Support\Cantidad;
use App\Modules\Nucleo\Support\DecimalApi;
use App\Modules\Nucleo\Support\Dinero;
use App\Modules\Nucleo\Support\SucursalOperacion;
use Illuminate\Support\Facades\DB;

final class AplicarConteo
{
    public function __construct(
        private readonly ConsultarConteo $conteos,
        private readonly BloquearExistenciasConteo $bloqueos,
        private readonly InventarioService $inventario,
    ) {}

    public function ejecutar(Usuario $usuario, string $ulid): ConteoInventario
    {
        $sucursal = SucursalOperacion::paraFiltro($usuario, null);

        return DB::transaction(function () use ($usuario, $ulid, $sucursal): ConteoInventario {
            $conteo = $this->conteos->bloquearBorrador($usuario, $ulid, $sucursal);
            $lineas = $conteo->lineas()->orderBy('variante_id')->orderBy('id')->lockForUpdate()->get();
            [$stocks, $productos, $lotes] = $this->bloqueos->ejecutar(
                $conteo, array_values($lineas->pluck('variante_id')->map(fn ($id) => (int) $id)->all()), $usuario->id,
            );
            $sobrante = $faltante = 0;
            $valorSobrante = $valorFaltante = Dinero::desde(0);
            foreach ($lineas as $linea) {
                $diferencia = Cantidad::restar($linea->contado, $linea->existencia_al_capturar);
                if ($diferencia === 0) {
                    continue;
                }
                $variante = (int) $linea->variante_id;
                $stock = $stocks[$variante];
                $cantidad = abs($diferencia);
                $entrada = $diferencia > 0;
                $lote = null;
                $datos = DatosLote::desde($linea->lote_codigo, $linea->caducidad_capturada);
                if ($productos[$variante]->maneja_lotes) {
                    if ($linea->clave_lote === 'sin-lote') {
                        throw new LineaFueraDeConteoException($variante);
                    }
                    if ($entrada) {
                        $existente = $this->buscarLote($lotes[$variante], $linea->lote_id);
                        if ($existente !== null) {
                            $datos = new DatosLote($existente->codigo, $existente->fecha_caducidad, $existente->caducidad_precision);
                        }
                        $lote = $this->inventario->agregarAlLote($stock, (int) $conteo->tenant_id, $lotes[$variante], $cantidad, $datos);
                    } else {
                        $lote = $this->buscarLote($lotes[$variante], $linea->lote_id);
                        if ($lote === null) {
                            throw new LineaFueraDeConteoException($variante);
                        }
                        $this->inventario->descontarDelLote($stock, $lote, $cantidad);
                    }
                } elseif ($linea->clave_lote !== 'sin-lote') {
                    throw new LineaFueraDeConteoException($variante);
                }

                $costo = $stock->getAttribute('costo_promedio');
                $valor = Dinero::desdeProducto((string) $costo, Cantidad::cadena($cantidad));
                $this->inventario->registrarMovimientoConStock(
                    $stock, $entrada ? 'entrada' : 'salida', $cantidad, 'conteo', $usuario->id,
                    $conteo->getTable(), (int) $conteo->getKey(), lote: $lote,
                );

                if ($entrada) {
                    $sobrante = Cantidad::sumar($sobrante, $cantidad);
                    $valorSobrante = $valorSobrante->sumar($valor);
                } else {
                    $faltante = Cantidad::sumar($faltante, $cantidad);
                    $valorFaltante = $valorFaltante->sumar($valor);
                }
            }

            $conteo->update([
                'estado' => 'aplicado',
                'aplicado_por' => $usuario->id,
                'aplicado_en' => now(),
                'resumen' => [
                    'cantidad_sobrante' => DecimalApi::cantidad($sobrante),
                    'cantidad_faltante' => DecimalApi::cantidad($faltante),
                    'cantidad_neta' => DecimalApi::cantidad(Cantidad::restar($sobrante, $faltante)),
                    'valor_sobrante' => $valorSobrante->aCadena(),
                    'valor_faltante' => $valorFaltante->aCadena(),
                    'valor_neto' => $valorSobrante->restar($valorFaltante)->aCadena(),
                ],
            ]);

            return $conteo->load('lineas');
        });
    }

    /** @param list<InventarioLote> $lotes */
    private function buscarLote(array $lotes, ?int $id): ?InventarioLote
    {
        foreach ($lotes as $lote) {
            if ($lote->getKey() === $id) {
                return $lote;
            }
        }

        return null;
    }
}
