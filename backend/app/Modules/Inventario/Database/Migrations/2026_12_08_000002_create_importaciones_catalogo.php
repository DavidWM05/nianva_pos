<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('importaciones_catalogo', function (Blueprint $table): void {
            $table->id();
            $table->char('ulid', 26);
            $table->foreignId('tenant_id')->constrained('tenants');
            $table->foreignId('sucursal_id')->constrained('sucursales');
            $table->string('estado', 20);
            $table->boolean('actualizar');
            $table->string('archivo');
            $table->json('resumen');
            $table->json('errores');
            $table->timestamp('vence_en')->index();
            $table->timestamps();
            $table->unique(['tenant_id', 'ulid']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('importaciones_catalogo');
    }
};
