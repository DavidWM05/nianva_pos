<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('gasto_categorias', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('tenant_id')->constrained('tenants')->cascadeOnDelete();
            $table->string('nombre', 120);
            $table->boolean('activo')->default(true);
            $table->boolean('es_sistema')->default(false);
            $table->unsignedInteger('orden')->default(0);
            $table->timestamps();
            $table->unique(['tenant_id', 'nombre']);
        });

        Schema::table('gastos', function (Blueprint $table): void {
            $table->unsignedBigInteger('categoria_id')->nullable();
            $table->string('estado', 12)->default('activo');
            $table->foreignId('anulado_por')->nullable()->constrained('usuarios')->restrictOnDelete();
            $table->dateTime('anulado_en')->nullable();
            $table->string('motivo_anulacion', 500)->nullable();
        });

        $tenants = DB::table('gastos')->join('sucursales', 'sucursales.id', '=', 'gastos.sucursal_id')
            ->select('sucursales.tenant_id')->distinct()->pluck('tenant_id');
        foreach ($tenants as $tenant) {
            $otros = DB::table('gasto_categorias')->insertGetId([
                'tenant_id' => $tenant, 'nombre' => 'Otros', 'activo' => true, 'es_sistema' => true, 'orden' => 8,
            ]);
            DB::table('gastos')->whereIn('sucursal_id', DB::table('sucursales')->where('tenant_id', $tenant)->select('id'))
                ->update(['categoria_id' => $otros]);
        }

        Schema::table('gastos', function (Blueprint $table): void {
            $table->unsignedBigInteger('categoria_id')->nullable(false)->change();
            $table->foreign('categoria_id')->references('id')->on('gasto_categorias')->restrictOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('gastos', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('categoria_id');
            $table->dropConstrainedForeignId('anulado_por');
            $table->dropColumn(['estado', 'anulado_en', 'motivo_anulacion']);
        });
        Schema::dropIfExists('gasto_categorias');
    }
};
