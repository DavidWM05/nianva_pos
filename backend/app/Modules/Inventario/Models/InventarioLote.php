<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Models;

use App\Modules\Inventario\Database\Factories\InventarioLoteFactory;
use App\Modules\Nucleo\Casts\CantidadDecimal;
use App\Modules\Nucleo\Models\Concerns\BelongsToTenant;
use App\Modules\Nucleo\Models\Concerns\TieneUlid;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property string $ulid
 * @property string|null $codigo
 * @property string|null $fecha_caducidad
 * @property string|null $caducidad_precision
 * @property int|float $cantidad
 * @property int $sucursal_id
 * @property int $variante_id
 */
#[Fillable(['tenant_id', 'sucursal_id', 'variante_id', 'codigo', 'fecha_caducidad', 'caducidad_precision', 'cantidad'])]
final class InventarioLote extends Model
{
    use BelongsToTenant, TieneUlid;

    /** @use HasFactory<InventarioLoteFactory> */
    use HasFactory;

    protected $table = 'inventario_lotes';

    /** @return BelongsTo<ProductoVariante, $this> */
    public function variante(): BelongsTo
    {
        return $this->belongsTo(ProductoVariante::class, 'variante_id');
    }

    protected function casts(): array
    {
        return ['cantidad' => CantidadDecimal::class];
    }
}
