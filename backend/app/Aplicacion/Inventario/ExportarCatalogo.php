<?php

declare(strict_types=1);

namespace App\Aplicacion\Inventario;

use App\Modules\Inventario\Models\InventarioLote;
use App\Modules\Inventario\Models\Producto;
use App\Modules\Inventario\Models\ProductoVariante;
use App\Modules\Metricas\Exceptions\LimiteExportacionReporteException;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Support\DecimalApi;
use App\Modules\Nucleo\Support\SucursalOperacion;
use App\Modules\Precios\Models\PrecioEscalon;
use App\Modules\UnidadesMedida\Models\UnidadMedida;

final class ExportarCatalogo
{
    private const LIMITE = 10000;

    /**
     * @param  array<string,int>  $atributos
     * @return iterable<list<string|null>>
     */
    public function ejecutar(Usuario $usuario, array $atributos): iterable
    {
        $tenant = (int) $usuario->getAttribute('tenant_id');
        $sucursal = SucursalOperacion::paraEscritura($usuario, null);
        $unidades = UnidadMedida::query()->pluck('nombre', 'id');
        $consulta = ProductoVariante::query()->where('tenant_id', $tenant)->whereHas('producto')
            ->with(['producto.categoria', 'producto.departamento', 'valoresAtributo.valor',
                'stock' => fn ($consulta) => $consulta->where('sucursal_id', $sucursal)]);
        if ($consulta->count() > self::LIMITE) {
            throw new LimiteExportacionReporteException(self::LIMITE);
        }

        return (function () use ($consulta, $atributos, $tenant, $sucursal, $unidades): iterable {
            foreach ($consulta->lazyById(300) as $variante) {
                $producto = $variante->producto;
                if (! $producto instanceof Producto) {
                    continue;
                }
                $stock = $producto->tipo === 'servicio' ? null : $variante->stock->first();
                $lote = $producto->maneja_lotes ? InventarioLote::query()->where('tenant_id', $tenant)
                    ->where('sucursal_id', $sucursal)->where('variante_id', $variante->id)
                    ->where('cantidad', '>', 0)->limit(2)->get() : null;
                $detalleLote = $lote?->count() === 1 ? $lote->first() : null;
                $escalones = PrecioEscalon::query()->where('tenant_id', $tenant)->where('variante_id', $variante->id)
                    ->orderBy('cantidad_minima')->limit(2)->get();
                $fila = [
                    $producto->getAttribute('nombre'),
                    $producto->tipo,
                    $producto->categoria?->getAttribute('nombre'),
                    $producto->departamento?->getAttribute('nombre'),
                    $unidades->get($variante->getAttribute('unidad_medida_id')),
                    $variante->codigo_barras,
                    DecimalApi::dinero($variante->precio_venta ?? $producto->getAttribute('precio_venta')),
                    DecimalApi::dinero($variante->costo ?? $producto->getAttribute('precio_compra')),
                    $producto->tasa_iva,
                    $producto->exento_iva ? '1' : '0',
                    $stock === null ? null : DecimalApi::cantidad($stock->getAttribute('stock_actual')),
                    $stock === null ? null : DecimalApi::cantidad($stock->getAttribute('stock_minimo')),
                    $producto->maneja_lotes ? '1' : '0',
                    $detalleLote?->codigo,
                    $detalleLote?->fecha_caducidad,
                    $escalones->get(0)?->getAttribute('cantidad_minima'),
                    $escalones->get(0)?->getAttribute('precio'),
                    $escalones->get(1)?->getAttribute('cantidad_minima'),
                    $escalones->get(1)?->getAttribute('precio'),
                    $variante->plu,
                ];
                foreach ($atributos as $id) {
                    $fila[] = $variante->valoresAtributo->firstWhere('atributo_id', $id)?->valor?->valor;
                }
                yield array_map(static fn ($celda): ?string => $celda === null ? null : (string) $celda, $fila);
            }
        })();
    }
}
