<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Support;

use App\Modules\Nucleo\Support\ReglasTenant;
use Illuminate\Validation\Rule;

final class CamposProducto
{
    /** @return array<string, mixed> */
    public static function reglas(int $tenantId, bool $alta, mixed $tipo, bool $manejaLotes): array
    {
        return [
            'nombre' => ['required', 'string', 'max:200'],
            'tipo' => ['sometimes', 'in:inventariable,servicio'],
            'descripcion' => ['nullable', 'string'],
            'categoria_id' => ['nullable', 'integer', ReglasTenant::existe('categorias', $tenantId)],
            'departamento_id' => ['nullable', 'integer', ReglasTenant::existe('departamentos', $tenantId)],
            'precio_compra' => [$alta ? 'required' : 'sometimes', 'numeric', 'decimal:0,2', 'min:0'],
            'precio_venta' => ['nullable', 'numeric', 'decimal:0,2', 'min:0'],
            'tasa_iva' => ['nullable', 'numeric', 'decimal:0,4', 'regex:/\A(?:0|8|16)(?:\.0{1,4})?\z/'],
            'exento_iva' => ['sometimes', 'boolean'],
            'imagen_url' => ['nullable', 'string', 'max:500'],
            'no_resurtible' => ['nullable', 'boolean'],
            'sin_descuento' => ['nullable', 'boolean'],
            'maneja_lotes' => ['sometimes', 'boolean', Rule::prohibitedIf($tipo === 'servicio' && $manejaLotes)],
            'dias_aviso_caducidad' => ['nullable', 'integer', 'min:0', 'max:65535'],
        ];
    }
}
