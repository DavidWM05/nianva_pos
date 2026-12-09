<?php

namespace App\Modules\Gastos\Models;

use App\Modules\Gastos\Database\Factories\GastoFactory;
use App\Modules\Gastos\Support\CategoriasGastoBase;
use App\Modules\Nucleo\Models\Concerns\BelongsToTenantViaRelacion;
use App\Modules\Nucleo\Models\Concerns\RutaPorUlid;
use App\Modules\Nucleo\Models\Concerns\TieneUlid;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Tpv\Models\CajaSesion;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * Sin tenant_id propio y a DOS saltos de la fila que si lo tiene:
 * caja_sesion tampoco tiene tenant_id propio (hereda de sucursal).
 * tenantRelacion() usa notacion de puntos 'cajaSesion.sucursal' -- mismo
 * patron ya usado en ApartadoAbonoPago (Apartados) para 'abono.apartado'.
 *
 * @property string $ulid
 * @property int $caja_sesion_id
 * @property int $sucursal_id
 * @property int $usuario_id
 * @property int $categoria_id
 * @property string $descripcion
 * @property string $monto
 * @property string $estado
 * @property int|null $anulado_por
 * @property Carbon|null $anulado_en
 * @property string|null $motivo_anulacion
 */
#[Fillable(['caja_sesion_id', 'sucursal_id', 'usuario_id', 'descripcion', 'monto', 'categoria_id', 'estado', 'anulado_por', 'anulado_en', 'motivo_anulacion'])]
class Gasto extends Model
{
    use BelongsToTenantViaRelacion;

    /** @use HasFactory<GastoFactory> */
    use HasFactory;

    use RutaPorUlid;
    use TieneUlid;

    const CREATED_AT = 'fecha';

    const UPDATED_AT = null;

    protected $table = 'gastos';

    protected $attributes = ['estado' => 'activo'];

    protected function casts(): array
    {
        return [
            'monto' => 'decimal:2',
            'fecha' => 'datetime',
            'anulado_en' => 'datetime',
        ];
    }

    protected static function booted(): void
    {
        static::creating(static function (self $gasto): void {
            if ($gasto->getAttribute('categoria_id') !== null) {
                return;
            }
            $sucursal = Sucursal::sinTenant()->whereKey($gasto->sucursal_id)->firstOrFail();
            $gasto->categoria_id = CategoriasGastoBase::otros((int) $sucursal->getAttribute('tenant_id'))->id;
        });
    }

    public static function tenantRelacion(): string
    {
        return 'cajaSesion.sucursal';
    }

    /** @return BelongsTo<GastoCategoria, $this> */
    public function categoria(): BelongsTo
    {
        return $this->belongsTo(GastoCategoria::class, 'categoria_id');
    }

    /** @return BelongsTo<CajaSesion, $this> */
    public function cajaSesion(): BelongsTo
    {
        return $this->belongsTo(CajaSesion::class);
    }

    public function sucursal(): BelongsTo
    {
        return $this->belongsTo(Sucursal::class);
    }

    public function usuario(): BelongsTo
    {
        return $this->belongsTo(Usuario::class);
    }
}
