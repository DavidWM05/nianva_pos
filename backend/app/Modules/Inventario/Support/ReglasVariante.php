<?php

namespace App\Modules\Inventario\Support;

use App\Modules\Inventario\Exceptions\ProductoInactivoException;
use App\Modules\Inventario\Exceptions\VarianteInactivaException;
use App\Modules\Inventario\Models\Producto;
use App\Modules\Inventario\Models\ProductoVariante;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Exists;

/**
 * Regla reutilizable para validar que una variante pertenezca al tenant
 * activo. producto_variantes no tiene tenant_id propio: el scope se aplica
 * sobre producto.tenant_id (API-05).
 */
final class ReglasVariante
{
    /** @param list<int> $ids */
    public static function exigirActivas(int $tenantId, array $ids): void
    {
        $variantes = ProductoVariante::sinTenant()
            ->whereIn('producto_id', Producto::sinTenant()->where('tenant_id', $tenantId)->select('id'))
            ->whereKey($ids)
            ->with(['producto' => fn ($consulta) => $consulta->withoutGlobalScopes()->where('tenant_id', $tenantId)])
            ->get();

        foreach ($variantes as $variante) {
            $producto = $variante->getRelation('producto');
            if ($producto instanceof Producto && ! $producto->getAttribute('activo')) {
                throw new ProductoInactivoException;
            }

            if (! $variante->getAttribute('activo')) {
                throw new VarianteInactivaException;
            }
        }
    }

    public static function delTenant(int $tenantId): Exists
    {
        return Rule::exists('producto_variantes', 'id')->where(
            fn ($query) => $query->whereIn(
                'producto_id',
                Producto::sinTenant()->where('tenant_id', $tenantId)->select('id'),
            ),
        );
    }
}
