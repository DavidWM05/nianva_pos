<?php

declare(strict_types=1);

namespace App\Modules\Nucleo\Models;

use App\Modules\Nucleo\Database\Factories\OrdenMetodoPagoFactory;
use App\Modules\Nucleo\Models\Concerns\BelongsToTenant;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * D27: posición de un método de cobro (propio o global) en el cobro de un negocio.
 *
 * @property int $metodo_pago_id
 * @property int $orden
 */
#[Fillable(['tenant_id', 'metodo_pago_id', 'orden'])]
class OrdenMetodoPago extends Model
{
    use BelongsToTenant;

    /** @use HasFactory<OrdenMetodoPagoFactory> */
    use HasFactory;

    const CREATED_AT = null;

    const UPDATED_AT = null;

    protected $table = 'metodos_pago_orden';

    protected function casts(): array
    {
        return [
            'metodo_pago_id' => 'integer',
            'orden' => 'integer',
        ];
    }

    /** @return BelongsTo<MetodoPago, $this> */
    public function metodoPago(): BelongsTo
    {
        return $this->belongsTo(MetodoPago::class);
    }
}
