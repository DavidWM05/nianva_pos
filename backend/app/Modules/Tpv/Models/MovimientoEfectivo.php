<?php

declare(strict_types=1);

namespace App\Modules\Tpv\Models;

use App\Modules\Nucleo\Models\Concerns\BelongsToTenant;
use App\Modules\Nucleo\Models\Concerns\RutaPorUlid;
use App\Modules\Nucleo\Models\Concerns\TieneUlid;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Tpv\Database\Factories\MovimientoEfectivoFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $tenant_id
 * @property int $caja_sesion_id
 * @property string $monto
 * @property 'retiro'|'deposito' $tipo
 * @property 'activo'|'anulado' $estado
 * @property string $ulid
 * @property string $folio
 * @property string $motivo
 * @property int $usuario_id
 * @property int|null $supervisor_id
 * @property int|null $anulado_por
 * @property Carbon|null $anulado_en
 * @property Carbon|null $created_at
 * @property string|null $motivo_anulacion
 */
#[Fillable(['tenant_id', 'caja_sesion_id', 'usuario_id', 'supervisor_id', 'tipo', 'monto', 'motivo', 'folio', 'estado', 'anulado_por', 'anulado_en', 'motivo_anulacion'])]
final class MovimientoEfectivo extends Model
{
    use BelongsToTenant, RutaPorUlid, TieneUlid;

    /** @use HasFactory<MovimientoEfectivoFactory> */
    use HasFactory;

    protected $table = 'movimientos_efectivo';

    protected function casts(): array
    {
        return ['monto' => 'decimal:2', 'anulado_en' => 'datetime'];
    }

    /** @return BelongsTo<CajaSesion, $this> */
    public function cajaSesion(): BelongsTo
    {
        return $this->belongsTo(CajaSesion::class);
    }

    /** @return BelongsTo<Usuario, $this> */
    public function usuario(): BelongsTo
    {
        return $this->belongsTo(Usuario::class);
    }
}
