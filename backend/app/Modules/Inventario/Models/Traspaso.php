<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Models;

use App\Modules\Inventario\Database\Factories\TraspasoFactory;
use App\Modules\Nucleo\Models\Concerns\BelongsToTenant;
use App\Modules\Nucleo\Models\Concerns\RutaPorUlid;
use App\Modules\Nucleo\Models\Concerns\TieneUlid;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property string $ulid
 * @property int $tenant_id
 * @property int $sucursal_origen_id
 * @property int $sucursal_destino_id
 * @property string $folio
 * @property string $estado
 * @property \Illuminate\Support\Carbon $enviado_en
 * @property \Illuminate\Support\Carbon|null $recibido_en
 * @property \Illuminate\Support\Carbon|null $cancelado_en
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

    protected function casts(): array
    {
        return ['enviado_en' => 'datetime', 'recibido_en' => 'datetime', 'cancelado_en' => 'datetime'];
    }
}
