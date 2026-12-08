<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Models;

use App\Modules\Inventario\Database\Factories\TraspasoFactory;
use App\Modules\Nucleo\Models\Concerns\BelongsToTenant;
use App\Modules\Nucleo\Models\Concerns\RutaPorUlid;
use App\Modules\Nucleo\Models\Concerns\TieneUlid;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Usuario;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property string $ulid
 * @property int $tenant_id
 * @property int $sucursal_origen_id
 * @property int $sucursal_destino_id
 * @property string $folio
 * @property string $estado
 * @property Carbon $enviado_en
 * @property Carbon|null $recibido_en
 * @property Carbon|null $cancelado_en
 */
#[Fillable(['tenant_id', 'sucursal_origen_id', 'sucursal_destino_id', 'folio', 'estado', 'enviado_por', 'enviado_en', 'recibido_por', 'recibido_en', 'cancelado_por', 'cancelado_en'])]
final class Traspaso extends Model
{
    use BelongsToTenant, RutaPorUlid, TieneUlid;

    /** @use HasFactory<TraspasoFactory> */
    use HasFactory;

    protected $table = 'traspasos';

    /** @return HasMany<TraspasoLinea, $this> */
    public function lineas(): HasMany
    {
        return $this->hasMany(TraspasoLinea::class, 'traspaso_id');
    }

    /** @return BelongsTo<Sucursal, $this> */
    public function sucursalOrigen(): BelongsTo
    {
        return $this->belongsTo(Sucursal::class, 'sucursal_origen_id');
    }

    /** @return BelongsTo<Sucursal, $this> */
    public function sucursalDestino(): BelongsTo
    {
        return $this->belongsTo(Sucursal::class, 'sucursal_destino_id');
    }

    /** @return BelongsTo<Usuario, $this> */
    public function enviadoPor(): BelongsTo
    {
        return $this->belongsTo(Usuario::class, 'enviado_por');
    }

    /** @return BelongsTo<Usuario, $this> */
    public function recibidoPor(): BelongsTo
    {
        return $this->belongsTo(Usuario::class, 'recibido_por');
    }

    /** @return BelongsTo<Usuario, $this> */
    public function canceladoPor(): BelongsTo
    {
        return $this->belongsTo(Usuario::class, 'cancelado_por');
    }

    protected function casts(): array
    {
        return ['enviado_en' => 'datetime', 'recibido_en' => 'datetime', 'cancelado_en' => 'datetime'];
    }
}
