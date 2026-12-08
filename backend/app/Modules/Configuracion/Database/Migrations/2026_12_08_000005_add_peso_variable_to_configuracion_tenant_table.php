<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * D20: etiquetas de báscula (EAN-13 de circulación restringida): prefijo en un rango de 20 a 29,
 * el PLU con 4 o 5 dígitos y el valor en gramos (peso) o en centavos (importe). Apagado por
 * defecto, que deja el comportamiento de hoy.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('configuracion_tenant', function (Blueprint $table): void {
            $table->boolean('peso_variable_activo')->default(false);
            $table->unsignedTinyInteger('peso_variable_prefijo_desde')->default(20);
            $table->unsignedTinyInteger('peso_variable_prefijo_hasta')->default(29);
            $table->unsignedTinyInteger('peso_variable_digitos_plu')->default(5);
            $table->string('peso_variable_valor', 10)->default('peso');
        });
    }

    public function down(): void
    {
        Schema::table('configuracion_tenant', function (Blueprint $table): void {
            $table->dropColumn(['peso_variable_activo', 'peso_variable_prefijo_desde', 'peso_variable_prefijo_hasta', 'peso_variable_digitos_plu', 'peso_variable_valor']);
        });
    }
};
