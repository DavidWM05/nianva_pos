<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private const ORIGINALES = ['saldo_inicial', 'venta', 'anulacion', 'gasto', 'abono_cxc', 'pago_cxp', 'abono_apartado', 'recarga_gc', 'devolucion'];

    private const NUEVOS = ['retiro', 'deposito', 'reverso'];

    public function up(): void
    {
        Schema::table('caja_movimientos', function (Blueprint $table): void {
            $table->enum('tipo', [...self::ORIGINALES, ...self::NUEVOS])->change();
        });
    }

    public function down(): void
    {
        if (DB::table('caja_movimientos')->whereIn('tipo', self::NUEVOS)->exists()) {
            throw new RuntimeException('La reversión eliminaría tipos de asientos ya usados en el libro de caja.');
        }

        Schema::table('caja_movimientos', function (Blueprint $table): void {
            $table->enum('tipo', self::ORIGINALES)->change();
        });
    }
};
