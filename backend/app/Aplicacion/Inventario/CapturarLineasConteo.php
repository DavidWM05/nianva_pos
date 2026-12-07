<?php

declare(strict_types=1);

namespace App\Aplicacion\Inventario;

use App\Modules\Inventario\Dtos\CapturaConteo;
use App\Modules\Inventario\Dtos\DatosLote;
use App\Modules\Inventario\Dtos\LineaCapturada;
use App\Modules\Inventario\Exceptions\ConteoNoTotalException;
use App\Modules\Inventario\Exceptions\LineaFueraDeConteoException;
use App\Modules\Inventario\Exceptions\LoteRequeridoException;
use App\Modules\Inventario\Models\ConteoInventario;
use App\Modules\Inventario\Models\InventarioLote;
use App\Modules\Inventario\Models\InventarioStock;
use App\Modules\Inventario\Models\Producto;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Support\Cantidad;
use App\Modules\Nucleo\Support\SucursalOperacion;
use Illuminate\Support\Facades\DB;

final class CapturarLineasConteo
{
    public function __construct(private readonly ConsultarConteo $conteos, private readonly BloquearExistenciasConteo $bloqueos) {}

    public function ejecutar(Usuario $usuario, string $ulid, CapturaConteo $captura): ConteoInventario
    {
        $sucursal = SucursalOperacion::paraFiltro($usuario, null);

        return DB::transaction(function () use ($usuario, $ulid, $captura, $sucursal): ConteoInventario {
            $conteo = $this->conteos->bloquearBorrador($usuario, $ulid, $sucursal);
            [$stocks, $productos, $lotes] = $this->bloqueos->ejecutar($conteo, array_column($captura->lineas, 'varianteId'), $usuario->id);
            foreach ($captura->lineas as $linea) {
                $variante = $linea->varianteId;
                $this->capturar($conteo, $linea, $stocks[$variante], $productos[$variante], $lotes[$variante], $usuario->id, $captura->sumar);
            }

            return $conteo->load('lineas');
        });
    }

    public function noContadosACero(Usuario $usuario, string $ulid): ConteoInventario
    {
        $sucursal = SucursalOperacion::paraFiltro($usuario, null);

        return DB::transaction(function () use ($usuario, $ulid, $sucursal): ConteoInventario {
            $conteo = $this->conteos->bloquearBorrador($usuario, $ulid, $sucursal);
            if ($conteo->alcance !== 'total') {
                throw new ConteoNoTotalException;
            }

            $variantes = array_values(InventarioStock::query()->where('sucursal_id', $conteo->sucursal_id)
                ->where('stock_actual', '>', 0)->pluck('variante_id')->map(fn ($id) => (int) $id)->all());
            [$stocks, $productos, $lotes] = $this->bloqueos->ejecutar($conteo, $variantes, $usuario->id);
            foreach ($stocks as $variante => $stock) {
                if (! $productos[$variante]->maneja_lotes) {
                    $this->capturar($conteo, new LineaCapturada($variante, 0), $stock, $productos[$variante], [], $usuario->id, false, soloNueva: true);

                    continue;
                }

                foreach ($lotes[$variante] as $lote) {
                    if ($lote->cantidad > 0) {
                        $this->capturar($conteo, new LineaCapturada($variante, 0, $lote->ulid), $stock, $productos[$variante], $lotes[$variante], $usuario->id, false, soloNueva: true);
                    }
                }
            }

            return $conteo->load('lineas');
        });
    }

    /** @param list<InventarioLote> $lotes */
    private function capturar(ConteoInventario $conteo, LineaCapturada $linea, InventarioStock $stock, Producto $producto, array $lotes, int $usuario, bool $sumar, bool $soloNueva = false): void
    {
        $enAlcance = match ($conteo->alcance) {
            'categoria' => in_array($producto->getAttribute('categoria_id'), $conteo->seleccion, true),
            'departamento' => in_array($producto->getAttribute('departamento_id'), $conteo->seleccion, true),
            'productos' => in_array($producto->getKey(), $conteo->seleccion, true),
            default => true,
        };
        $datos = DatosLote::desde($linea->codigo, $linea->caducidad);
        if (! $enAlcance || (! $producto->maneja_lotes && ($linea->loteUlid !== null || ! $datos->estaVacio()))) {
            throw new LineaFueraDeConteoException($linea->varianteId);
        }
        if ($producto->maneja_lotes && $linea->loteUlid === null && $datos->estaVacio()) {
            throw new LoteRequeridoException;
        }

        $lote = null;
        foreach ($lotes as $candidato) {
            if ($linea->loteUlid !== null ? $candidato->ulid === $linea->loteUlid
                : ($candidato->codigo === $datos->codigo && $candidato->fecha_caducidad === $datos->fecha)) {
                $lote = $candidato;
                break;
            }
        }
        if ($linea->loteUlid !== null && $lote === null) {
            throw new LineaFueraDeConteoException($linea->varianteId);
        }
        if ($lote !== null) {
            $datos = new DatosLote($lote->codigo, $lote->fecha_caducidad, $lote->caducidad_precision);
        }
        $clave = $producto->maneja_lotes ? hash('sha256', serialize([$datos->codigo, $datos->fecha])) : 'sin-lote';
        $registro = $conteo->lineas()->firstOrNew(['variante_id' => $linea->varianteId, 'clave_lote' => $clave]);
        if ($soloNueva && $registro->exists) {
            return;
        }

        $conservarFoto = $sumar && $registro->exists;
        $registro->fill([
            'tenant_id' => $conteo->tenant_id,
            'lote_id' => $lote?->getKey(),
            'lote_codigo' => $datos->codigo,
            'caducidad_capturada' => $lote->fecha_caducidad ?? $linea->caducidad,
            'existencia_al_capturar' => $conservarFoto ? $registro->existencia_al_capturar
                : ($producto->maneja_lotes ? ($lote === null ? 0 : $lote->cantidad) : $stock->getAttribute('stock_actual')),
            'contado' => $conservarFoto ? Cantidad::sumar($registro->contado, $linea->contado) : $linea->contado,
            'capturado_por' => $usuario,
            'capturado_en' => now(),
        ])->save();
    }
}
