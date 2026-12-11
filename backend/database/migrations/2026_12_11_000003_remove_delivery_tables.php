<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Delivery se retiro del producto (TREN-G4): pedidos y sus items dejan de
     * existir. La limpieza alcanza bases de desarrollo y demostracion.
     */
    public function up(): void
    {
        Schema::dropIfExists('pedido_items');
        Schema::dropIfExists('pedidos');

        $permisos = DB::table('permisos')->where('modulo', 'pedidos')->pluck('id');
        DB::table('rol_permisos')->whereIn('permiso_id', $permisos)->delete();
        DB::table('permisos')->where('modulo', 'pedidos')->delete();
    }

    /** El modulo fue retirado; no se recrea nada. */
    public function down(): void {}
};
