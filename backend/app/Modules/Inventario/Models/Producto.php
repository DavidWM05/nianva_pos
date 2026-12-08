<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Models;

use App\Modules\Inventario\Database\Factories\ProductoFactory;
use App\Modules\Nucleo\Models\Concerns\BelongsToTenant;
use App\Modules\Nucleo\Models\Tenant;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Facades\Storage;

/**
 * @property string|null $tasa_iva
 * @property bool $exento_iva
 * @property int $tenant_id
 * @property bool $maneja_lotes
 * @property 'inventariable'|'servicio' $tipo
 * @property int|null $dias_aviso_caducidad
 * @property string|null $imagen_url
 * @property string|null $imagen_archivo
 */
#[Fillable([
    'tenant_id', 'categoria_id', 'departamento_id', 'nombre', 'descripcion',
    'tipo',
    'tasa_iva', 'exento_iva', 'precio_compra', 'precio_venta', 'imagen_url', 'no_resurtible', 'sin_descuento', 'activo', 'maneja_lotes', 'dias_aviso_caducidad',
])]
class Producto extends Model
{
    use BelongsToTenant, SoftDeletes;

    /** @use HasFactory<ProductoFactory> */
    use HasFactory;

    protected $table = 'productos';

    protected static function booted(): void
    {
        static::forceDeleted(function (Producto $producto): void {
            $archivo = $producto->imagen_archivo;
            if ($archivo !== null) {
                $producto->getConnection()->afterCommit(
                    fn () => Storage::disk(config()->string('imagenes-productos.disco'))->delete($archivo),
                );
            }
        });
    }

    protected function casts(): array
    {
        return [
            'tasa_iva' => 'decimal:4',
            'exento_iva' => 'boolean',
            'precio_compra' => 'decimal:2',
            'precio_venta' => 'decimal:2',
            'no_resurtible' => 'boolean',
            'sin_descuento' => 'boolean',
            'activo' => 'boolean',
            'maneja_lotes' => 'boolean',
            'dias_aviso_caducidad' => 'integer',
        ];
    }

    public function tenant(): BelongsTo
    {
        return $this->belongsTo(Tenant::class);
    }

    public function categoria(): BelongsTo
    {
        return $this->belongsTo(Categoria::class);
    }

    public function departamento(): BelongsTo
    {
        return $this->belongsTo(Departamento::class);
    }

    public function variantes(): HasMany
    {
        return $this->hasMany(ProductoVariante::class);
    }
}
