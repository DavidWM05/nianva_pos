<?php

declare(strict_types=1);

namespace App\Modules\Configuracion\Models;

use App\Modules\Configuracion\Database\Factories\ConfiguracionTenantFactory;
use App\Modules\Nucleo\Models\Concerns\BelongsToTenant;
use App\Modules\Nucleo\Models\Tenant;
use App\Modules\Nucleo\Services\TenantContext;
use App\Modules\Nucleo\Support\Paleta;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property bool $cupon_combinable_con_promociones
 * @property string $tasa_iva_default
 * @property string|null $margen_descuento_supervisor
 * @property string|null $umbral_descuadre_supervisor
 * @property string|null $margen_objetivo D18: porcentaje sobre el precio sin IVA; null = apagado
 * @property int $dias_aviso_caducidad
 * @property bool $peso_variable_activo D20: interpreta etiquetas de báscula en el TPV
 * @property int $peso_variable_prefijo_desde
 * @property int $peso_variable_prefijo_hasta
 * @property int $peso_variable_digitos_plu 4 o 5
 * @property string $peso_variable_valor 'peso' (gramos) o 'importe' (centavos)
 * @property bool $cierre_ciego D25: el cajero no ve el esperado ni la diferencia
 * @property Paleta $paleta
 * @property string $moneda
 * @property string $zona_horaria
 * @property string|null $perfil_giro clave de app/Modules/Configuracion/PerfilesGiro (ARQ-07)
 */
#[Fillable([
    'tenant_id', 'paleta', 'moneda', 'zona_horaria', 'mensaje_ticket', 'logo_url', 'mostrar_rfc',
    'mostrar_telefono', 'mostrar_correo', 'backup_auto', 'backup_frecuencia', 'backup_ultimo',
    'codigo_barras_automatico', 'modulos_activos', 'tasa_iva_default', 'margen_objetivo', 'cupon_combinable_con_promociones',
    'perfil_giro', 'margen_descuento_supervisor', 'umbral_descuadre_supervisor', 'dias_aviso_caducidad',
    'peso_variable_activo', 'peso_variable_prefijo_desde', 'peso_variable_prefijo_hasta', 'peso_variable_digitos_plu',
    'peso_variable_valor', 'cierre_ciego',
])]
class ConfiguracionTenant extends Model
{
    use BelongsToTenant;

    /** @use HasFactory<ConfiguracionTenantFactory> */
    use HasFactory;

    public const MARGEN_DESCUENTO_SUPERVISOR_DEFAULT = '50.00';

    public const UMBRAL_DESCUADRE_SUPERVISOR_DEFAULT = '100.00';

    public $timestamps = false;

    protected $table = 'configuracion_tenant';

    protected function casts(): array
    {
        return [
            'paleta' => Paleta::class,
            'cupon_combinable_con_promociones' => 'boolean',
            'tasa_iva_default' => 'decimal:4',
            'mostrar_rfc' => 'boolean',
            'mostrar_telefono' => 'boolean',
            'mostrar_correo' => 'boolean',
            'backup_auto' => 'boolean',
            'backup_ultimo' => 'datetime',
            'codigo_barras_automatico' => 'boolean',
            'modulos_activos' => 'array',
            'margen_descuento_supervisor' => 'decimal:2',
            'margen_objetivo' => 'decimal:2',
            'umbral_descuadre_supervisor' => 'decimal:2',
            'dias_aviso_caducidad' => 'integer',
            'peso_variable_activo' => 'boolean',
            'peso_variable_prefijo_desde' => 'integer',
            'peso_variable_prefijo_hasta' => 'integer',
            'peso_variable_digitos_plu' => 'integer',
            'cierre_ciego' => 'boolean',
        ];
    }

    public function tenant(): BelongsTo
    {
        return $this->belongsTo(Tenant::class);
    }

    /**
     * Config del tenant activo resuelta via TenantContext, para que ningun
     * otro modulo tenga que hacer su propio
     * ->where('tenant_id', ...)->first(). Null si el contexto no esta
     * resuelto o no tiene tenant activo (superadmin).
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
