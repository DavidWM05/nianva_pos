<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Models;

use App\Modules\Inventario\Database\Factories\MotivoAjusteFactory;
use App\Modules\Nucleo\Models\Concerns\BelongsToTenant;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

/**
 * D28: motivo de una entrada o salida manual. Su tipo deriva el motivo del kardex (ajuste o
 * merma) y su nombre se copia al renglón como foto (kardex.motivo_detalle).
 *
 * @property int $id
 * @property string $nombre
 * @property 'ajuste'|'merma' $tipo
 * @property bool $activo
 */
#[Fillable(['tenant_id', 'nombre', 'tipo', 'activo'])]
class MotivoAjuste extends Model
{
    use BelongsToTenant;

    /** @use HasFactory<MotivoAjusteFactory> */
    use HasFactory;

    protected $table = 'motivos_ajuste';

    protected function casts(): array
    {
        return ['activo' => 'boolean'];
    }
}
