<?php

namespace App\Modules\NotasCredito\Models;

use App\Modules\Crm\Models\Cliente;
use App\Modules\Devoluciones\Models\Devolucion;
use App\Modules\NotasCredito\Database\Factories\NotaCreditoFactory;
use App\Modules\Nucleo\Models\Concerns\BelongsToSucursal;
use App\Modules\Nucleo\Models\Concerns\BelongsToTenant;
use App\Modules\Nucleo\Models\Concerns\RutaPorUlid;
use App\Modules\Nucleo\Models\Concerns\TieneUlid;
use App\Modules\Nucleo\Models\Tenant;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/** @property Carbon|null $fecha_expiracion */
#[Fillable([
    'tenant_id', 'cliente_id', 'devolucion_id', 'monto_original',
    'saldo_disponible', 'fecha_expiracion', 'estado',
])]
class NotaCredito extends Model
{
    use BelongsToSucursal;
    use BelongsToTenant;

    /** @use HasFactory<NotaCreditoFactory> */
    use HasFactory;

    use RutaPorUlid;
    use TieneUlid;

    protected $table = 'notas_credito';

    protected function casts(): array
    {
        return [
            'monto_original' => 'decimal:2',
            'saldo_disponible' => 'decimal:2',
            'fecha_expiracion' => 'date',
            'created_at' => 'datetime',
            'updated_at' => 'datetime',
        ];
    }

    public static function sucursalRelacion(): string
    {
        return 'devolucion';
    }

    public function tenant(): BelongsTo
    {
        return $this->belongsTo(Tenant::class);
    }

    public function cliente(): BelongsTo
    {
        return $this->belongsTo(Cliente::class);
    }

    public function devolucion(): BelongsTo
    {
        return $this->belongsTo(Devolucion::class);
    }

    /** @return HasMany<NotaCreditoUso, $this> */
    public function usos(): HasMany
    {
        // DAT-04: nota_credito_usos es el libro de la nota; los usos son sus renglones de tipo uso.
        return $this->hasMany(NotaCreditoUso::class)->where('tipo', 'uso');
    }
}
