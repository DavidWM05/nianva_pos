<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('productos', function (Blueprint $table): void {
            $table->boolean('maneja_lotes')->default(false);
            $table->unsignedSmallInteger('dias_aviso_caducidad')->nullable();
        });

        Schema::create('inventario_lotes', function (Blueprint $table): void {
            $table->id();
            $table->char('ulid', 26);
            $table->foreignId('tenant_id')->constrained();
            $table->foreignId('sucursal_id')->constrained('sucursales');
            $table->foreignId('variante_id')->constrained('producto_variantes');
            $table->string('codigo', 60)->nullable();
            $table->date('fecha_caducidad')->nullable();
            $table->string('caducidad_precision', 3)->nullable();
            $table->decimal('cantidad', 14, 3);
            $table->timestamps();
            $table->unique(['tenant_id', 'ulid']);

            $table->string('codigo_clave', 480)->storedAs("hex(coalesce(codigo, ''))");
            $table->string('fecha_clave', 10)->storedAs("coalesce(fecha_caducidad, '')");
            $table->unique(['tenant_id', 'sucursal_id', 'variante_id', 'codigo_clave', 'fecha_clave'], 'inventario_lotes_identidad_unique');
            $table->index(['sucursal_id', 'variante_id', 'fecha_caducidad'], 'inventario_lotes_fefo_index');
        });

        Schema::table('kardex', function (Blueprint $table): void {
            $table->foreignId('lote_id')->nullable()->constrained('inventario_lotes');
        });

        Schema::table('compra_detalles', function (Blueprint $table): void {
            $table->string('lote_codigo', 60)->nullable();
            $table->date('fecha_caducidad')->nullable();
            $table->string('caducidad_precision', 3)->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('compra_detalles', function (Blueprint $table): void {
            $table->dropColumn(['lote_codigo', 'fecha_caducidad', 'caducidad_precision']);
        });
        Schema::table('kardex', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('lote_id');
        });
        Schema::dropIfExists('inventario_lotes');
        Schema::table('productos', function (Blueprint $table): void {
            $table->dropColumn(['maneja_lotes', 'dias_aviso_caducidad']);
        });
    }
};
