<?php

declare(strict_types=1);

namespace App\Modules\Tpv\Models;

use App\Modules\Nucleo\Models\Concerns\BelongsToTenantViaRelacion;
use App\Modules\Nucleo\Models\Concerns\TieneUlid;
use App\Modules\Nucleo\Models\MetodoPago;
use App\Modules\Nucleo\Scopes\TenantScopeViaRelacion;
use App\Modules\Tpv\Database\Factories\CajaCierreMetodoFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $metodo_pago_id
 * @property string $total_teorico
 * @property string $monto_contado
 * @property string $diferencia
 * @property string|null $monto_conciliado
 * @property string|null $diferencia_conciliada
 * @property int|null $conciliado_por
 * @property Carbon|null $conciliado_en
 * @property string|null $nota_conciliacion
 */
#[Fillable(['caja_sesion_id', 'metodo_pago_id', 'total_teorico', 'monto_contado', 'diferencia', 'monto_conciliado', 'diferencia_conciliada', 'conciliado_por', 'conciliado_en', 'nota_conciliacion'])]
class CajaCierreMetodo extends Model
{
    use BelongsToTenantViaRelacion;

    /** @use HasFactory<CajaCierreMetodoFactory> */
    use HasFactory;

    use TieneUlid;

    public $timestamps = false;

    protected $table = 'caja_cierre_metodos';

    protected function casts(): array
    {
        return ['total_teorico' => 'decimal:2', 'monto_contado' => 'decimal:2', 'diferencia' => 'decimal:2', 'monto_conciliado' => 'decimal:2', 'diferencia_conciliada' => 'decimal:2', 'conciliado_en' => 'datetime'];
    }

    public static function tenantRelacion(): string
    {
        return 'caja.sucursal';
    }

    /** @return BelongsTo<CajaSesion, $this> */
    public function caja(): BelongsTo
    {
        return $this->belongsTo(CajaSesion::class, 'caja_sesion_id');
    }

    /** @return BelongsTo<MetodoPago, $this> */
    public function metodoPago(): BelongsTo
    {
        return $this->belongsTo(MetodoPago::class);
    }

    /** @return Builder<CajaCierreMetodo> */
    public static function sinTenant(): Builder
    {
        return static::withoutGlobalScope(TenantScopeViaRelacion::class);
    }
}
