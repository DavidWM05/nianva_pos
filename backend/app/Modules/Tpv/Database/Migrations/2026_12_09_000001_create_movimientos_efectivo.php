<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('movimientos_efectivo', function (Blueprint $table): void {
            $table->id();
            $table->char('ulid', 26);
            $table->foreignId('tenant_id')->constrained('tenants')->restrictOnDelete();
            $table->foreignId('caja_sesion_id')->constrained('caja_sesiones')->restrictOnDelete();
            $table->foreignId('usuario_id')->constrained('usuarios')->restrictOnDelete();
            $table->foreignId('supervisor_id')->nullable()->constrained('usuarios')->restrictOnDelete();
            $table->enum('tipo', ['retiro', 'deposito']);
            $table->decimal('monto', 12, 2);
            $table->string('motivo', 500);
            $table->string('folio', 60);
            $table->enum('estado', ['activo', 'anulado'])->default('activo');
            $table->foreignId('anulado_por')->nullable()->constrained('usuarios')->restrictOnDelete();
            $table->timestamp('anulado_en')->nullable();
            $table->string('motivo_anulacion', 500)->nullable();
            $table->timestamps();
            $table->unique(['tenant_id', 'ulid']);
            $table->unique(['tenant_id', 'folio']);
            $table->index('caja_sesion_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('movimientos_efectivo');
    }
};
