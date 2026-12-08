<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Models;

use App\Modules\Inventario\Database\Factories\TraspasoLineaFactory;
use App\Modules\Nucleo\Casts\CantidadDecimal;
use App\Modules\Nucleo\Casts\CantidadFormateadaNullable;
use App\Modules\Nucleo\Models\Concerns\BelongsToTenant;
use App\Modules\Nucleo\Models\Concerns\TieneUlid;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property string $ulid
 * @property int $variante_id
 * @property int|float $cantidad_enviada
 * @property string|null $cantidad_recibida
 * @property string $costo_unitario
 */
#[Fillable(['tenant_id', 'traspaso_id', 'variante_id', 'cantidad_enviada', 'cantidad_recibida', 'costo_unitario'])]
final class TraspasoLinea extends Model
{
    use BelongsToTenant, TieneUlid;

    /** @use HasFactory<TraspasoLineaFactory> */
    use HasFactory;

    protected $table = 'traspaso_lineas';

    /** @return BelongsTo<ProductoVariante, $this> */
    public function variante(): BelongsTo
    {
        return $this->belongsTo(ProductoVariante::class, 'variante_id');
    }

    protected function casts(): array
    {
        return [
            'cantidad_enviada' => CantidadDecimal::class,
            'cantidad_recibida' => CantidadFormateadaNullable::class.':3',
            'costo_unitario' => 'decimal:2',
        ];
    }
}
