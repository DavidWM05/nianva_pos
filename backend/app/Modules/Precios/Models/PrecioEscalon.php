<?php

declare(strict_types=1);

namespace App\Modules\Precios\Models;

use App\Modules\Nucleo\Models\Concerns\BelongsToTenant;
use App\Modules\Precios\Database\Factories\PrecioEscalonFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['tenant_id', 'variante_id', 'cantidad_minima', 'precio'])]
final class PrecioEscalon extends Model
{
    use BelongsToTenant;

    /** @use HasFactory<PrecioEscalonFactory> */
    use HasFactory;

    protected $table = 'precio_escalones';

    protected function casts(): array
    {
        return ['cantidad_minima' => 'decimal:3', 'precio' => 'decimal:2'];
    }
}
