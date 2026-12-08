<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Models;

use App\Modules\Inventario\Database\Factories\ProductoVarianteFactory;
use App\Modules\Inventario\Support\UnidadDeVariante;
use App\Modules\Nucleo\Models\Concerns\BelongsToTenantViaRelacion;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use InvalidArgumentException;

/**
 * @property string|null $precio_venta
 * @property string|null $costo
 * @property string|null $codigo_barras
 * @property string|null $plu D21: para las etiquetas de báscula
 * @property int|null $unidad_medida_id D5: null es pieza
 *
 * Conserva BelongsToTenantViaRelacion para las consultas (el scope sigue
 * resolviendose via producto.tenant_id). tenant_id se copia del producto al
 * crear la variante y sirve para el UNIQUE(tenant_id, codigo_barras).
 */
#[Fillable(['tenant_id', 'producto_id', 'codigo_barras', 'activo', 'unidad_medida_id', 'es_granel', 'precio_venta', 'costo', 'plu'])]
class ProductoVariante extends Model
{
    use BelongsToTenantViaRelacion;

    /** @use HasFactory<ProductoVarianteFactory> */
    use HasFactory;

    const UPDATED_AT = null;

    protected $table = 'producto_variantes';

    protected $attributes = ['precio_venta' => null, 'costo' => null];

    protected $hidden = ['es_granel'];

    protected function casts(): array
    {
        return ['activo' => 'boolean', 'es_granel' => 'boolean', 'precio_venta' => 'decimal:2', 'costo' => 'decimal:2'];
    }

    protected static function booted(): void
    {
        static::creating(function (self $variante): void {
            $producto = Producto::sinTenant()->whereKey($variante->producto_id)->first();

            if ($producto === null) {
                throw new InvalidArgumentException("El producto {$variante->producto_id} no existe.");
            }

            if ($variante->tenant_id === null) {
                $variante->tenant_id = $producto->tenant_id;

                return;
            }

            if ((int) $variante->tenant_id !== (int) $producto->tenant_id) {
                throw new InvalidArgumentException(
                    "La variante y el producto {$producto->id} pertenecen a tenants distintos."
                );
            }
        });

        // D5: es_granel sale del tipo de la unidad. Sin unidad (pieza) se conserva lo que traiga,
        // así una variante creada con es_granel explícito no cambia.
        static::saving(function (self $variante): void {
            if ($variante->exists && ! $variante->isDirty('unidad_medida_id')) {
                return;
            }
            $unidad = $variante->getAttribute('unidad_medida_id');
            if ($unidad !== null) {
                $variante->setAttribute('es_granel', UnidadDeVariante::esFraccionaria((int) $unidad));
            } elseif ($variante->exists) {
                $variante->setAttribute('es_granel', false);
            }
        });
    }

    public static function tenantRelacion(): string
    {
        return 'producto';
    }

    public function producto(): BelongsTo
    {
        return $this->belongsTo(Producto::class);
    }

    public function stock(): HasMany
    {
        return $this->hasMany(InventarioStock::class, 'variante_id');
    }

    public function kardex(): HasMany
    {
        return $this->hasMany(Kardex::class, 'variante_id');
    }

    /**
     * ARQ-07: los valores de atributo de la variante (a lo mas uno por atributo).
     *
     * @return HasMany<VarianteAtributoValor, $this>
     */
    public function valoresAtributo(): HasMany
    {
        return $this->hasMany(VarianteAtributoValor::class, 'variante_id');
    }

    /**
     * ARQ-07: nombre de la variante con los valores de sus atributos, unidos y en el orden del
     * atributo ("M / Rojo"). Null si la variante no tiene atributos. Pide valoresAtributo.valor.atributo
     * cargado (modelos estrictos, DAT-14).
     */
    public function nombreDeAtributos(): ?string
    {
        $partes = $this->valoresAtributo
            ->filter(fn (VarianteAtributoValor $fila) => $fila->valor !== null && $fila->valor->atributo !== null)
            ->sortBy(fn (VarianteAtributoValor $fila) => [$fila->valor?->atributo->orden ?? 0, $fila->atributo_id])
            ->map(fn (VarianteAtributoValor $fila) => $fila->valor?->valor)
            ->filter()
            ->values()
            ->all();

        return $partes === [] ? null : implode(' / ', array_map('strval', $partes));
    }
}
