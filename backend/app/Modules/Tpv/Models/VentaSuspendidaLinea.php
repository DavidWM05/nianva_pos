<?php

declare(strict_types=1);

namespace App\Modules\Tpv\Models;

use App\Modules\Inventario\Models\ProductoVariante;
use App\Modules\Nucleo\Models\Concerns\BelongsToTenantViaRelacion;
use App\Modules\Nucleo\Scopes\TenantScopeViaRelacion;
use App\Modules\Tpv\Database\Factories\VentaSuspendidaLineaFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['variante_id', 'presentacion_id', 'cantidad'])]
final class VentaSuspendidaLinea extends Model
{
    use BelongsToTenantViaRelacion;

    /** @use HasFactory<VentaSuspendidaLineaFactory> */
    use HasFactory;

    public $timestamps = false;

    protected $table = 'venta_suspendida_lineas';

    /** @return BelongsTo<ProductoVariante, $this> */
    public function variante(): BelongsTo
    {
        return $this->belongsTo(ProductoVariante::class);
    }

    /** @return Builder<self> */
    public static function sinTenant(): Builder
    {
        return self::withoutGlobalScope(TenantScopeViaRelacion::class);
    }

    public static function tenantRelacion(): string
    {
        return 'suspendida';
    }

    /** @return BelongsTo<VentaSuspendida, $this> */
    public function suspendida(): BelongsTo
    {
        return $this->belongsTo(VentaSuspendida::class, 'venta_suspendida_id');
    }
}
