<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Models;

use App\Modules\Inventario\Database\Factories\ConteoInventarioFactory;
use App\Modules\Nucleo\Models\Concerns\BelongsToTenant;
use App\Modules\Nucleo\Models\Concerns\RutaPorUlid;
use App\Modules\Nucleo\Models\Concerns\TieneUlid;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property string $ulid
 * @property int $tenant_id
 * @property int $sucursal_id
 * @property string $folio
 * @property string $alcance
 * @property list<int> $seleccion
 * @property bool $ciego
 * @property string $estado
 * @property int $creado_por
 * @property Carbon|null $created_at
 * @property Carbon|null $aplicado_en
 * @property array{cantidad_sobrante: string, cantidad_faltante: string, cantidad_neta: string, valor_sobrante: string, valor_faltante: string, valor_neto: string}|null $resumen
 */
#[Fillable(['tenant_id', 'sucursal_id', 'folio', 'alcance', 'seleccion', 'ciego', 'estado', 'creado_por', 'aplicado_por', 'aplicado_en', 'resumen'])]
final class ConteoInventario extends Model
{
    use BelongsToTenant, RutaPorUlid, TieneUlid;

    /** @use HasFactory<ConteoInventarioFactory> */
    use HasFactory;

    protected $table = 'conteos_inventario';

    /** @return HasMany<ConteoInventarioLinea, $this> */
    public function lineas(): HasMany
    {
        return $this->hasMany(ConteoInventarioLinea::class, 'conteo_id')->chaperone('conteo');
    }

    protected function casts(): array
    {
        return ['seleccion' => 'array', 'ciego' => 'boolean', 'aplicado_en' => 'datetime', 'resumen' => 'array'];
    }
}
