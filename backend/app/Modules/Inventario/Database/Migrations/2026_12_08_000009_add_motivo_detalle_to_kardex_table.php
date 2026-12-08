<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * D28: el nombre del motivo de ajuste al momento del movimiento. Es una foto: si el motivo
 * cambia de nombre después, el renglón del kardex conserva el original. El enum motivo no cambia.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('kardex', function (Blueprint $table): void {
            $table->string('motivo_detalle', 80)->nullable()->after('motivo');
        });
    }

    public function down(): void
    {
        Schema::table('kardex', function (Blueprint $table): void {
            $table->dropColumn('motivo_detalle');
        });
    }
};
