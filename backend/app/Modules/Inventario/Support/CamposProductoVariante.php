<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Support;

use Illuminate\Validation\Rule;

final class CamposProductoVariante
{
    /** @return array<string, mixed> */
    public static function reglas(int $tenantId, ?int $varianteId, bool $puedeGenerar = false): array
    {
        return [
            'precio_venta' => ['nullable', 'numeric', 'decimal:0,2', 'min:0', 'max:9999999999.99'],
            'costo' => ['nullable', 'numeric', 'decimal:0,2', 'min:0', 'max:9999999999.99'],
            'generar_codigo_barras' => ['sometimes', 'boolean', 'prohibits:codigo_barras', Rule::prohibitedIf(
                ! $puedeGenerar,
            )],
            'codigo_barras' => [
                'nullable', 'string', 'max:50',
                new CodigoEnOtroCatalogo('presentaciones', $tenantId),
                Rule::unique('producto_variantes', 'codigo_barras')
                    ->where('tenant_id', $tenantId)
                    ->ignore($varianteId),
            ],
            // ARQ-07: ids de atributo_valores, a lo mas uno por atributo. Si llega, reemplaza los
            // valores de la variante; si no llega, se conservan.
            'valores' => ['sometimes', 'array'],
            'valores.*' => ['integer', 'distinct', ReglasAtributo::valorDelTenant($tenantId)],
        ];
    }
}
