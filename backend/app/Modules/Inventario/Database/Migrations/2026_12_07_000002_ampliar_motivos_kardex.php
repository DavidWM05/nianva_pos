<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private const ORIGINALES = ['saldo_inicial', 'venta', 'compra', 'devolucion', 'merma', 'ajuste', 'apartado'];

    public function up(): void
    {
        Schema::table('kardex', function (Blueprint $table): void {
            $table->enum('motivo', [...self::ORIGINALES, 'conteo', 'traspaso'])->change();
        });
    }

    public function down(): void
    {
        DB::table('kardex')->whereIn('motivo', ['conteo', 'traspaso'])->update(['motivo' => 'ajuste']);

        Schema::table('kardex', function (Blueprint $table): void {
            $table->enum('motivo', self::ORIGINALES)->change();
        });
    }
};
