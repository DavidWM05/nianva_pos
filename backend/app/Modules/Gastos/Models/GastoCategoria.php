<?php

declare(strict_types=1);

namespace App\Modules\Gastos\Models;

use App\Modules\Gastos\Database\Factories\GastoCategoriaFactory;
use App\Modules\Nucleo\Models\Concerns\BelongsToTenant;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

/**
 * @property string $nombre
 * @property bool $activo
 * @property bool $es_sistema
 * @property int $orden
 */
#[Fillable(['tenant_id', 'nombre', 'activo', 'es_sistema', 'orden'])]
class GastoCategoria extends Model
{
    use BelongsToTenant;

    /** @use HasFactory<GastoCategoriaFactory> */
    use HasFactory;

    protected $table = 'gasto_categorias';

    protected function casts(): array
    {
        return ['activo' => 'boolean', 'es_sistema' => 'boolean', 'orden' => 'integer'];
    }
}
