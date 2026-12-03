<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('venta_pagos', function (Blueprint $table) {
            $table->decimal('efectivo_recibido', 12, 2)->nullable();
            $table->decimal('cambio', 12, 2)->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('venta_pagos', function (Blueprint $table) {
            $table->dropColumn(['efectivo_recibido', 'cambio']);
        });
    }
};
