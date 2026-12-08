<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * D5: una variante acepta cantidades con decimales si su unidad es fraccionaria. Hasta aquí
 * es_granel no lo activaba ningún flujo; se sincroniza con el tipo de la unidad de cada variante.
 * Las variantes sin unidad (pieza) conservan su valor.
 */
return new class extends Migration
{
    public function up(): void
    {
        $fraccionarias = DB::table('unidades_medida')->where('tipo', 'fraccionario')->pluck('id')->all();

        if ($fraccionarias !== []) {
            DB::table('producto_variantes')->whereIn('unidad_medida_id', $fraccionarias)->update(['es_granel' => true]);
        }
        DB::table('producto_variantes')->whereNotNull('unidad_medida_id')
            ->whereNotIn('unidad_medida_id', $fraccionarias)->update(['es_granel' => false]);
    }

    public function down(): void
    {
        // Migración de datos: es_granel queda como esté; no hay valor anterior que restaurar.
    }
};
