<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('configuracion_tenant', function (Blueprint $table): void {
            $table->unsignedSmallInteger('dias_aviso_caducidad')->default(30);
        });
    }

    public function down(): void
    {
        Schema::table('configuracion_tenant', function (Blueprint $table): void {
            $table->dropColumn('dias_aviso_caducidad');
        });
    }
};
