<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Payroll se retiro del producto (TREN-G2): empleados y nominas ya no existen
     * como modulo. Esta limpieza alcanza las bases de desarrollo y demostracion que
     * todavia tienen las tablas; las migraciones originales se borraron.
     */
    public function up(): void
    {
        Schema::dropIfExists('nomina_detalles');
        Schema::dropIfExists('nominas');
        Schema::dropIfExists('empleados');

        $permisos = DB::table('permisos')->where('modulo', 'payroll')->pluck('id');
        DB::table('rol_permisos')->whereIn('permiso_id', $permisos)->delete();
        DB::table('permisos')->where('modulo', 'payroll')->delete();
    }

    /** El modulo fue retirado; no se recrea nada. */
    public function down(): void {}
};
