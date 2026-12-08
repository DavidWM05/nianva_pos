<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * D21: PLU de la variante para las etiquetas de báscula (D20). Opcional y único por tenant
 * (DAT-09); se guarda sin ceros a la izquierda y la etiqueta lo rellena según sus dígitos.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('producto_variantes', function (Blueprint $table): void {
            $table->string('plu', 5)->nullable();
            $table->unique(['tenant_id', 'plu']);
        });
    }

    public function down(): void
    {
        Schema::table('producto_variantes', function (Blueprint $table): void {
            $table->dropUnique(['tenant_id', 'plu']);
            $table->dropColumn('plu');
        });
    }
};
