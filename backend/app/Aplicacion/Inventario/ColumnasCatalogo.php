<?php

declare(strict_types=1);

namespace App\Aplicacion\Inventario;

use App\Modules\Inventario\Models\Atributo;

final class ColumnasCatalogo
{
    public const BASE = [
        'nombre', 'tipo', 'categoria', 'departamento', 'unidad', 'codigo_barras',
        'precio_venta', 'costo', 'iva', 'exento_iva', 'existencia_inicial', 'stock_minimo',
        'maneja_lotes', 'lote', 'caducidad', 'mayoreo_desde_1', 'mayoreo_precio_1',
        'mayoreo_desde_2', 'mayoreo_precio_2', 'plu',
    ];

    /** @return array<string,int> */
    public static function atributos(int $tenant): array
    {
        return Atributo::query()->where('tenant_id', $tenant)->orderBy('orden')->orderBy('id')
            ->get()->mapWithKeys(fn (Atributo $atributo): array => ['atributo:'.$atributo->getAttribute('nombre') => $atributo->id])->all();
    }
}
