<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * D25: cierre ciego. Encendido, el cajero captura lo contado sin ver el esperado ni la diferencia;
 * los ve quien tenga caja.ver_esperado. Apagado por defecto, que deja el comportamiento de hoy.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('configuracion_tenant', function (Blueprint $table): void {
            $table->boolean('cierre_ciego')->default(false);
        });
    }

    public function down(): void
    {
        Schema::table('configuracion_tenant', function (Blueprint $table): void {
            $table->dropColumn('cierre_ciego');
        });
    }
};
