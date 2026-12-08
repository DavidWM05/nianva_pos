<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('traspasos', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('tenant_id')->constrained('tenants')->restrictOnDelete();
            $table->char('ulid', 26);
            $table->foreignId('sucursal_origen_id')->constrained('sucursales')->restrictOnDelete();
            $table->foreignId('sucursal_destino_id')->constrained('sucursales')->restrictOnDelete();
            $table->string('folio', 60);
            $table->enum('estado', ['en_transito', 'recibido', 'cancelado']);
            $table->foreignId('enviado_por')->constrained('usuarios')->restrictOnDelete();
            $table->dateTime('enviado_en');
            $table->foreignId('recibido_por')->nullable()->constrained('usuarios')->restrictOnDelete();
            $table->dateTime('recibido_en')->nullable();
            $table->foreignId('cancelado_por')->nullable()->constrained('usuarios')->restrictOnDelete();
            $table->dateTime('cancelado_en')->nullable();
            $table->timestamps();
            $table->unique(['tenant_id', 'ulid']);
            $table->unique(['tenant_id', 'sucursal_origen_id', 'folio']);
            $table->index(['tenant_id', 'sucursal_destino_id', 'estado']);
        });

        Schema::create('traspaso_lineas', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('tenant_id')->constrained('tenants')->restrictOnDelete();
            $table->char('ulid', 26);
            $table->foreignId('traspaso_id')->constrained('traspasos')->cascadeOnDelete();
            $table->foreignId('variante_id')->constrained('producto_variantes')->restrictOnDelete();
            $table->decimal('cantidad_enviada', 14, 3);
            $table->decimal('cantidad_recibida', 14, 3)->nullable();
            $table->decimal('costo_unitario', 12, 2);
            $table->timestamps();
            $table->unique(['tenant_id', 'ulid']);
            $table->unique(['tenant_id', 'traspaso_id', 'variante_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('traspaso_lineas');
        Schema::dropIfExists('traspasos');
    }
};
