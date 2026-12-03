<?php

declare(strict_types=1);

namespace App\Modules\Configuracion\Models;

use App\Modules\Configuracion\Database\Factories\AtributoTpvTerminalFactory;
use App\Modules\Nucleo\Models\Concerns\BelongsToTenant;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['tenant_id', 'configuracion_id', 'atributo_id', 'orden'])]
final class AtributoTpvTerminal extends Model
{
    use BelongsToTenant;

    /** @use HasFactory<AtributoTpvTerminalFactory> */
    use HasFactory;

    public $timestamps = false;

    protected $table = 'configuracion_tpv_atributos_terminal';
}
