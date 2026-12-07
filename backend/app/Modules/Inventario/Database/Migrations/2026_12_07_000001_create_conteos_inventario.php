<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('conteos_inventario', function (Blueprint $table): void {
            $table->id();
            $table->char('ulid', 26);
            $table->foreignId('tenant_id')->constrained('tenants')->restrictOnDelete();
            $table->foreignId('sucursal_id')->constrained('sucursales')->restrictOnDelete();
            $table->string('folio', 60);
            $table->enum('alcance', ['total', 'categoria', 'departamento', 'productos']);
            $table->json('seleccion');
            $table->boolean('ciego')->default(true);
            $table->enum('estado', ['borrador', 'aplicado', 'cancelado'])->default('borrador');
            $table->foreignId('creado_por')->constrained('usuarios')->restrictOnDelete();
            $table->foreignId('aplicado_por')->nullable()->constrained('usuarios')->restrictOnDelete();
            $table->dateTime('aplicado_en')->nullable();
            $table->json('resumen')->nullable();
            $table->timestamps();
            $table->unique(['tenant_id', 'ulid']);
            $table->unique(['tenant_id', 'sucursal_id', 'folio']);
        });

        Schema::create('conteo_inventario_lineas', function (Blueprint $table): void {
            $table->id();
            $table->char('ulid', 26);
            $table->foreignId('tenant_id')->constrained('tenants')->restrictOnDelete();
            $table->foreignId('conteo_id')->constrained('conteos_inventario')->cascadeOnDelete();
            $table->foreignId('variante_id')->constrained('producto_variantes')->restrictOnDelete();
            $table->foreignId('lote_id')->nullable()->constrained('inventario_lotes')->restrictOnDelete();
            $table->string('lote_codigo', 60)->nullable();
            $table->string('caducidad_capturada', 10)->nullable();
            $table->string('clave_lote', 160);
            $table->decimal('existencia_al_capturar', 14, 3);
            $table->decimal('contado', 14, 3);
            $table->foreignId('capturado_por')->constrained('usuarios')->restrictOnDelete();
            $table->dateTime('capturado_en');
            $table->timestamps();
            $table->unique(['tenant_id', 'ulid']);
            $table->unique(['tenant_id', 'conteo_id', 'variante_id', 'clave_lote'], 'uq_conteo_variante_lote');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('conteo_inventario_lineas');
        Schema::dropIfExists('conteos_inventario');
    }
};
