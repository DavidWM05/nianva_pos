<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * TREN-G5: se retiraron interacciones y campanas de CrmAvanzado. La
     * lealtad y el reporte CRM se conservan; esta limpieza alcanza las bases
     * de desarrollo y demostracion.
     */
    public function up(): void
    {
        Schema::dropIfExists('crm_interacciones');
        Schema::dropIfExists('crm_campanas');

        $permisos = DB::table('permisos')->whereIn('modulo', ['crm_interacciones', 'crm_campanas'])->pluck('id');
        DB::table('rol_permisos')->whereIn('permiso_id', $permisos)->delete();
        DB::table('permisos')->whereIn('modulo', ['crm_interacciones', 'crm_campanas'])->delete();
    }

    /** Lo retirado no se recrea. */
    public function down(): void {}
};
