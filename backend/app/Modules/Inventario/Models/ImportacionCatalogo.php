<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Models;

use App\Modules\Inventario\Database\Factories\ImportacionCatalogoFactory;
use App\Modules\Nucleo\Models\Concerns\BelongsToTenant;
use App\Modules\Nucleo\Models\Concerns\RutaPorUlid;
use App\Modules\Nucleo\Models\Concerns\TieneUlid;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * @property string $ulid
 * @property string $estado
 * @property string $archivo
 * @property bool $actualizar
 * @property Carbon $vence_en
 * @property int $tenant_id
 * @property int $sucursal_id
 * @property array{crear: int, actualizar: int, omitir: int, variantes: array{crear: int, actualizar: int, omitir: int}, categorias: list<string>, departamentos: list<string>, avisos: list<array{fila: int, columna: string, mensaje: string}>} $resumen
 * @property list<array{fila: int, columna: string, mensaje: string}> $errores
 */
#[Fillable(['estado', 'archivo', 'actualizar', 'resumen', 'errores', 'vence_en', 'tenant_id', 'sucursal_id'])]
final class ImportacionCatalogo extends Model
{
    use BelongsToTenant, RutaPorUlid, TieneUlid;

    /** @use HasFactory<ImportacionCatalogoFactory> */
    use HasFactory;

    protected $table = 'importaciones_catalogo';

    protected function casts(): array
    {
        return ['resumen' => 'array', 'errores' => 'array', 'vence_en' => 'datetime', 'actualizar' => 'boolean'];
    }
}
