<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Models;

use App\Modules\Inventario\Database\Factories\ConteoInventarioLineaFactory;
use App\Modules\Nucleo\Casts\CantidadDecimal;
use App\Modules\Nucleo\Models\Concerns\BelongsToTenant;
use App\Modules\Nucleo\Models\Concerns\TieneUlid;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property string $ulid
 * @property int $variante_id
 * @property int|null $lote_id
 * @property string|null $lote_codigo
 * @property string|null $caducidad_capturada
 * @property string $clave_lote
 * @property int|float $existencia_al_capturar
 * @property int|float $contado
 * @property ConteoInventario $conteo
 */
#[Fillable(['tenant_id', 'conteo_id', 'variante_id', 'lote_id', 'lote_codigo', 'caducidad_capturada', 'clave_lote', 'existencia_al_capturar', 'contado', 'capturado_por', 'capturado_en'])]
final class ConteoInventarioLinea extends Model
{
    use BelongsToTenant, TieneUlid;

    /** @use HasFactory<ConteoInventarioLineaFactory> */
    use HasFactory;

    protected $table = 'conteo_inventario_lineas';

    /** @return BelongsTo<ConteoInventario, $this> */
    public function conteo(): BelongsTo
    {
        return $this->belongsTo(ConteoInventario::class, 'conteo_id');
    }

    protected function casts(): array
    {
        return ['existencia_al_capturar' => CantidadDecimal::class, 'contado' => CantidadDecimal::class, 'capturado_en' => 'datetime'];
    }
}
