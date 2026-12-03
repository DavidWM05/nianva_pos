<?php

declare(strict_types=1);

namespace App\Modules\Configuracion\Models;

use App\Modules\Configuracion\Database\Factories\HerramientaTpvTerminalFactory;
use App\Modules\Configuracion\Enums\HerramientaTpv;
use App\Modules\Nucleo\Models\Concerns\BelongsToTenant;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['tenant_id', 'configuracion_id', 'herramienta', 'orden'])]
final class HerramientaTpvTerminal extends Model
{
    use BelongsToTenant;

    /** @use HasFactory<HerramientaTpvTerminalFactory> */
    use HasFactory;

    public $timestamps = false;

    protected $table = 'configuracion_tpv_herramientas_terminal';

    protected function casts(): array
    {
        return ['herramienta' => HerramientaTpv::class];
    }
}
