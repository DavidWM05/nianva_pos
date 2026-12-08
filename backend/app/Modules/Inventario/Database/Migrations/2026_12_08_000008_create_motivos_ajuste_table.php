<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * D28: catálogo de motivos de ajuste por tenant. El tipo dice qué motivo del kardex
 * (ajuste o merma) deriva cada uno; el kardex guarda el nombre como foto en motivo_detalle.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('motivos_ajuste', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('tenant_id')->constrained('tenants')->cascadeOnDelete();
            $table->string('nombre', 80);
            $table->enum('tipo', ['ajuste', 'merma']);
            $table->boolean('activo')->default(true);
            $table->timestamps();

            $table->unique(['tenant_id', 'nombre']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('motivos_ajuste');
    }
};
