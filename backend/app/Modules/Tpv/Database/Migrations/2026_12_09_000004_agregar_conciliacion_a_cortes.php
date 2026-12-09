<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('caja_cierre_metodos', function (Blueprint $table): void {
            $table->decimal('monto_conciliado', 12, 2)->nullable();
            $table->decimal('diferencia_conciliada', 12, 2)->nullable();
            $table->foreignId('conciliado_por')->nullable()->constrained('usuarios')->restrictOnDelete();
            $table->dateTime('conciliado_en')->nullable();
            $table->string('nota_conciliacion', 500)->nullable();
        });
        Schema::table('caja_sesiones', function (Blueprint $table): void {
            $table->foreignId('revisado_por')->nullable()->constrained('usuarios')->restrictOnDelete();
            $table->dateTime('revisado_en')->nullable();
            $table->string('nota_revision', 500)->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('caja_sesiones', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('revisado_por');
            $table->dropColumn(['revisado_en', 'nota_revision']);
        });
        Schema::table('caja_cierre_metodos', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('conciliado_por');
            $table->dropColumn(['monto_conciliado', 'diferencia_conciliada', 'conciliado_en', 'nota_conciliacion']);
        });
    }
};
