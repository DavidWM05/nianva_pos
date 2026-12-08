<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * D18: margen objetivo del negocio para el precio sugerido (porcentaje sobre el precio sin IVA).
 * Null = apagado, que deja el comportamiento de hoy.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('configuracion_tenant', function (Blueprint $table): void {
            $table->decimal('margen_objetivo', 5, 2)->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('configuracion_tenant', function (Blueprint $table): void {
            $table->dropColumn('margen_objetivo');
        });
    }
};
