<?php

declare(strict_types=1);

namespace App\Modules\Tpv\Models;

use App\Modules\Crm\Models\Cliente;
use App\Modules\Nucleo\Models\Concerns\BelongsToTenant;
use App\Modules\Nucleo\Models\Concerns\TieneUlid;
use App\Modules\Tpv\Database\Factories\VentaSuspendidaFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['tenant_id', 'sucursal_id', 'terminal_id', 'usuario_id', 'cliente_id', 'lista_precio_id', 'etiqueta'])]
final class VentaSuspendida extends Model
{
    use BelongsToTenant;

    /** @use HasFactory<VentaSuspendidaFactory> */
    use HasFactory;

    use TieneUlid;

    protected $table = 'ventas_suspendidas';

    /** @return BelongsTo<Cliente, $this> */
    public function cliente(): BelongsTo
    {
        return $this->belongsTo(Cliente::class);
    }

    /** @return HasMany<VentaSuspendidaLinea, $this> */
    public function lineas(): HasMany
    {
        return $this->hasMany(VentaSuspendidaLinea::class)->orderBy('id');
    }
}
