<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * D27: el orden de los métodos de cobro es de cada negocio. No va en metodos_pago porque
 * Efectivo, Tarjeta y Transferencia son filas globales que comparten todos los negocios.
 * Sin filas, el cobro los muestra por nombre, como antes.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('metodos_pago_orden', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('tenant_id')->constrained('tenants')->cascadeOnDelete();
            $table->foreignId('metodo_pago_id')->constrained('metodos_pago')->cascadeOnDelete();
            $table->unsignedSmallInteger('orden');
            $table->unique(['tenant_id', 'metodo_pago_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('metodos_pago_orden');
    }
};
