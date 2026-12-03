<?php

declare(strict_types=1);

namespace App\Modules\Configuracion\Models;

use App\Modules\Configuracion\Database\Factories\ConfiguracionTpvTenantFactory;
use App\Modules\Nucleo\Models\Concerns\BelongsToTenant;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

final class ConfiguracionTpvTenant extends Model
{
    use BelongsToTenant;
    use ConfiguracionTpv;

    /** @use HasFactory<ConfiguracionTpvTenantFactory> */
    use HasFactory;

    protected $table = 'configuracion_tpv_tenant';

    /** @return HasMany<AtributoTpvTenant, $this> */
    public function atributos(): HasMany
    {
        return $this->hasMany(AtributoTpvTenant::class, 'configuracion_id')->orderBy('orden');
    }

    /** @return HasMany<HerramientaTpvTenant, $this> */
    public function herramientas(): HasMany
    {
        return $this->hasMany(HerramientaTpvTenant::class, 'configuracion_id')->orderBy('orden');
    }
}
