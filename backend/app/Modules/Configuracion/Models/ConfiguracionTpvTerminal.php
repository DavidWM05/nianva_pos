<?php

declare(strict_types=1);

namespace App\Modules\Configuracion\Models;

use App\Modules\Configuracion\Database\Factories\ConfiguracionTpvTerminalFactory;
use App\Modules\Nucleo\Models\Concerns\BelongsToTenant;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

final class ConfiguracionTpvTerminal extends Model
{
    use BelongsToTenant;
    use ConfiguracionTpv;

    /** @use HasFactory<ConfiguracionTpvTerminalFactory> */
    use HasFactory;

    protected $table = 'configuracion_tpv_terminal';

    /** @return HasMany<AtributoTpvTerminal, $this> */
    public function atributos(): HasMany
    {
        return $this->hasMany(AtributoTpvTerminal::class, 'configuracion_id')->orderBy('orden');
    }

    /** @return HasMany<HerramientaTpvTerminal, $this> */
    public function herramientas(): HasMany
    {
        return $this->hasMany(HerramientaTpvTerminal::class, 'configuracion_id')->orderBy('orden');
    }
}
