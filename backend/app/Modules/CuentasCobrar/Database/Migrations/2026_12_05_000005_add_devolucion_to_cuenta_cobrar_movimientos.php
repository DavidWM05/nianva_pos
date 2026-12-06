<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('cuenta_cobrar_movimientos', function (Blueprint $table): void {
            $table->enum('tipo', ['saldo_inicial', 'abono', 'devolucion'])->change();
        });
    }

    public function down(): void
    {
        Schema::table('cuenta_cobrar_movimientos', function (Blueprint $table): void {
            $table->enum('tipo', ['saldo_inicial', 'abono'])->change();
        });
    }
};
