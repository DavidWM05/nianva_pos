<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Support;

use App\Modules\Nucleo\Support\ReglasTenant;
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
            // D21: número de 1 a 5 dígitos sin ceros a la izquierda; la etiqueta de báscula lo
            // rellena con ceros según los dígitos configurados.
            'plu' => [
                'nullable', 'string', 'max:5', 'regex:/\A[1-9][0-9]{0,4}\z/',
                Rule::unique('producto_variantes', 'plu')
                    ->where('tenant_id', $tenantId)
                    ->ignore($varianteId),
            ],
            // D5: la unidad decide si la variante acepta decimales (es_granel). Global o del
            // tenant, y activa; null es pieza.
            'unidad_medida_id' => [
                'sometimes', 'nullable', 'integer',
                ReglasTenant::existeGlobalODelTenant('unidades_medida', $tenantId)->where('activo', true),
            ],
            // ARQ-07: ids de atributo_valores, a lo mas uno por atributo. Si llega, reemplaza los
            // valores de la variante; si no llega, se conservan.
            'valores' => ['sometimes', 'array'],
            'valores.*' => ['integer', 'distinct', ReglasAtributo::valorDelTenant($tenantId)],
        ];
    }
}
