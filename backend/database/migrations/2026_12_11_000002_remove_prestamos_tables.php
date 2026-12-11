<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Prestamos se retiro del producto (TREN-G3): sus tablas y permisos dejan
     * de existir. La limpieza alcanza bases de desarrollo y demostracion.
     */
    public function up(): void
    {
        Schema::dropIfExists('prestamo_pagos');
        Schema::dropIfExists('prestamos');

        $permisos = DB::table('permisos')->where('modulo', 'prestamos')->pluck('id');
        DB::table('rol_permisos')->whereIn('permiso_id', $permisos)->delete();
        DB::table('permisos')->where('modulo', 'prestamos')->delete();
    }

    /** El modulo fue retirado; no se recrea nada. */
    public function down(): void {}
};
