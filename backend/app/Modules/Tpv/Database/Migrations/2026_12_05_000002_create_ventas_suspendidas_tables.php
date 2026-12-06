<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('ventas_suspendidas', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('tenant_id')->constrained('tenants');
            $table->char('ulid', 26);
            $table->foreignId('sucursal_id')->constrained('sucursales');
            $table->foreignId('terminal_id')->constrained('terminales');
            $table->foreignId('usuario_id')->constrained('usuarios');
            $table->foreignId('cliente_id')->constrained('clientes');
            $table->foreignId('lista_precio_id')->nullable()->constrained('listas_precio')->nullOnDelete();
            $table->string('etiqueta', 120)->nullable();
            $table->timestamps();
            $table->unique(['tenant_id', 'ulid']);
            $table->index(['tenant_id', 'sucursal_id', 'created_at']);
        });

        Schema::create('venta_suspendida_lineas', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('venta_suspendida_id')->constrained('ventas_suspendidas')->cascadeOnDelete();
            $table->foreignId('variante_id')->constrained('producto_variantes');
            $table->foreignId('presentacion_id')->nullable()->constrained('presentaciones');
            $table->decimal('cantidad', 14, 3);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('venta_suspendida_lineas');
        Schema::dropIfExists('ventas_suspendidas');
    }
};
