<?php

declare(strict_types=1);

namespace App\Aplicacion\Inventario;

use App\Modules\Inventario\Models\InventarioLote;
use App\Modules\Inventario\Models\InventarioStock;
use App\Modules\Inventario\Models\Producto;
use App\Modules\Inventario\Models\ProductoVariante;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Support\Cantidad;
use App\Modules\Nucleo\Support\Dinero;
use LogicException;

final class RevisarConteo
{
    public function __construct(private readonly ConsultarConteo $conteos) {}

    /**
     * @return array{productos_no_contados: int, lineas?: list<array{id: string, cantidad_diferencia: int|float, valor: string}>, resumen?: array<string, string|int|float>}
     */
    public function ejecutar(Usuario $usuario, string $ulid): array
    {
        $conteo = $this->conteos->ejecutar($usuario, $ulid);
        $stocks = InventarioStock::query()->with('variante.producto')
            ->where('sucursal_id', $conteo->sucursal_id)->get()->keyBy('variante_id');
        $capturadas = $conteo->lineas->groupBy('variante_id');
        $productos = [];

        if ($conteo->estado === 'borrador' && $conteo->alcance === 'total') {
            $lotes = InventarioLote::query()->where('sucursal_id', $conteo->sucursal_id)
                ->where('cantidad', '>', 0)->get()->groupBy('variante_id');
            foreach ($stocks as $variante => $stock) {
                if ($stock->getAttribute('stock_actual') <= 0) {
                    continue;
                }
                $varianteModelo = $stock->getRelation('variante');
                $producto = $varianteModelo instanceof ProductoVariante ? $varianteModelo->getRelation('producto') : null;
                if (! $producto instanceof Producto) {
                    throw new LogicException('El stock del conteo no tiene producto.');
                }
                $lineas = $capturadas->get($variante, collect());
                $pendiente = $producto->maneja_lotes
                    ? $lotes->get($variante, collect())->contains(fn (InventarioLote $lote) => ! $lineas->contains(
                        fn ($linea) => $linea->clave_lote === hash('sha256', serialize([$lote->codigo, $lote->fecha_caducidad])),
                    ))
                    : $lineas->isEmpty();
                if ($pendiente) {
                    $productos[$producto->getKey()] = true;
                }
            }
        }

        $resultado = ['productos_no_contados' => count($productos)];
        if ($conteo->ciego && ! $usuario->tienePermiso('inventario.aplicar_conteo')) {
            return $resultado;
        }
        if ($conteo->estado !== 'borrador') {
            return $resultado;
        }

        $sobrante = $faltante = 0;
        $valorSobrante = $valorFaltante = Dinero::desde(0);
        $lineas = [];
        foreach ($conteo->lineas as $linea) {
            $diferencia = Cantidad::restar($linea->contado, $linea->existencia_al_capturar);
            $stock = $stocks->get($linea->variante_id);
            if ($stock === null) {
                throw new LogicException('La línea del conteo no tiene stock.');
            }
            $costo = (string) $stock->getAttribute('costo_promedio');
            $valor = Dinero::desdeProducto($costo, Cantidad::cadena($diferencia));
            $lineas[] = ['id' => $linea->ulid, 'cantidad_diferencia' => $diferencia, 'valor' => $valor->aCadena()];
            if ($diferencia > 0) {
                $sobrante = Cantidad::sumar($sobrante, $diferencia);
                $valorSobrante = $valorSobrante->sumar($valor);
            } elseif ($diferencia < 0) {
                $faltante = Cantidad::restar($faltante, $diferencia);
                $valorFaltante = $valorFaltante->restar($valor);
            }
        }

        return $resultado + ['lineas' => $lineas, 'resumen' => [
            'cantidad_sobrante' => $sobrante,
            'cantidad_faltante' => $faltante,
            'cantidad_neta' => Cantidad::restar($sobrante, $faltante),
            'valor_sobrante' => $valorSobrante->aCadena(),
            'valor_faltante' => $valorFaltante->aCadena(),
            'valor_neto' => $valorSobrante->restar($valorFaltante)->aCadena(),
        ]];
    }
}
