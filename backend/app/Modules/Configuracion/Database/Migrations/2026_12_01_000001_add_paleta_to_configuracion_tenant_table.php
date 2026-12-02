<?php

declare(strict_types=1);

use App\Modules\Nucleo\Support\Paleta;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('configuracion_tenant', function (Blueprint $table): void {
            $table->string('paleta', 24)->default(Paleta::Nianva->value);
        });
    }

    public function down(): void
    {
        Schema::table('configuracion_tenant', function (Blueprint $table): void {
            $table->dropColumn('paleta');
        });
    }
};
