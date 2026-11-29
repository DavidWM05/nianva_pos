<?php

namespace App\Modules\Nucleo\Models;

use App\Modules\Nucleo\Database\Factories\LicenciaLocalFactory;
use App\Modules\Nucleo\Models\Concerns\BelongsToTenant;
use App\Modules\Nucleo\Services\TenantContext;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'tenant_id', 'tipo', 'plan_id', 'fecha_inicio', 'fecha_expiracion', 'prueba_desde',
    'estado', 'token_firmado', 'ultima_validacion', 'codigo_activacion', 'ultimo_contacto', 'soporte_hasta', 'rechazo_remoto',
])]
class LicenciaLocal extends Model
{
    use BelongsToTenant;

    /** @use HasFactory<LicenciaLocalFactory> */
    use HasFactory;

    protected $table = 'licencia_local';

    protected $hidden = ['codigo_activacion', 'token_firmado'];

    protected function casts(): array
    {
        return [
            'fecha_inicio' => 'date',
            'fecha_expiracion' => 'date',
            'ultima_validacion' => 'datetime',
            'prueba_desde' => 'immutable_datetime',
            'ultimo_contacto' => 'datetime',
            'soporte_hasta' => 'date',
            'codigo_activacion' => 'encrypted',
        ];
    }

    public function tieneCredencial(): bool
    {
        return $this->getAttribute('codigo_activacion') !== null || $this->getAttribute('token_firmado') !== null;
    }

    public function tenant(): BelongsTo
    {
        return $this->belongsTo(Tenant::class);
    }

    public function plan(): BelongsTo
    {
        return $this->belongsTo(PlanSuscripcion::class, 'plan_id');
    }

    /**
     * Mismo patron que ConfiguracionTenant::actual()/ConfiguracionSeguridad::actual().
     */
    public static function actual(): ?self
    {
        $tenantId = app(TenantContext::class)->id();

        if ($tenantId === null) {
            return null;
        }

        return static::where('tenant_id', $tenantId)->first();
    }
}
