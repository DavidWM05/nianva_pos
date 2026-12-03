<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('terminales', function (Blueprint $table): void {
            $table->unique(['tenant_id', 'id'], 'terminales_tenant_id_criterio_tpv');
        });

        foreach (['tenant', 'terminal'] as $nivel) {
            $nombre = 'configuracion_tpv_'.$nivel;
            $hereda = $nivel === 'terminal';
            Schema::create($nombre, function (Blueprint $table) use ($hereda): void {
                $table->id();
                $table->foreignId('tenant_id')->constrained('tenants')->cascadeOnDelete();
                if ($hereda) {
                    $table->unsignedBigInteger('terminal_id');
                    $table->foreign(['tenant_id', 'terminal_id'], 'configuracion_tpv_terminal_tenant_fk')
                        ->references(['tenant_id', 'id'])->on('terminales')->cascadeOnDelete();
                    $table->unique(['tenant_id', 'terminal_id']);
                    $table->boolean('atributos_personalizados')->nullable();
                    $table->boolean('herramientas_personalizadas')->nullable();
                } else {
                    $table->unique('tenant_id');
                    $table->unsignedInteger('campos_personalizados')->default(0);
                }
                $table->enum('perfil_operativo', ['retail', 'tecnico', 'rapida', 'medida', 'general'])->nullable($hereda);
                $table->enum('vista_catalogo', ['cuadricula', 'lista', 'express'])->nullable($hereda);
                $table->enum('densidad', ['comoda', 'compacta'])->nullable($hereda);
                $table->enum('formato_impresion', ['58mm', '80mm', 'carta'])->nullable($hereda);
                foreach (['mostrar_imagenes', 'mostrar_sku', 'mostrar_existencias', 'modo_tactil',
                    'impresion_automatica', 'mostrar_confirmacion', 'sonidos_activos'] as $campo) {
                    $table->boolean($campo)->nullable($hereda);
                }
                $table->unsignedTinyInteger('ancho_carrito')->nullable($hereda);
                $table->foreignId('metodo_pago_predeterminado_id')->nullable()->constrained('metodos_pago')->nullOnDelete();
                $table->timestamps();
            });

            Schema::create('configuracion_tpv_atributos_'.$nivel, function (Blueprint $table) use ($nombre): void {
                $table->id();
                $table->foreignId('tenant_id')->constrained('tenants')->cascadeOnDelete();
                $table->foreignId('configuracion_id')->constrained($nombre)->cascadeOnDelete();
                $table->foreignId('atributo_id')->constrained('atributos')->cascadeOnDelete();
                $table->unsignedSmallInteger('orden');
                $table->unique(['tenant_id', 'configuracion_id', 'atributo_id'], 'tpv_atributo_'.$nombre.'_unico');
            });

            Schema::create('configuracion_tpv_herramientas_'.$nivel, function (Blueprint $table) use ($nombre): void {
                $table->id();
                $table->foreignId('tenant_id')->constrained('tenants')->cascadeOnDelete();
                $table->foreignId('configuracion_id')->constrained($nombre)->cascadeOnDelete();
                $table->enum('herramienta', ['consulta_precio', 'descuentos', 'devoluciones', 'historial', 'caja', 'bloqueo']);
                $table->unsignedSmallInteger('orden');
                $table->unique(['tenant_id', 'configuracion_id', 'herramienta'], 'tpv_herramienta_'.$nombre.'_unica');
            });
        }
    }

    public function down(): void
    {
        foreach (['terminal', 'tenant'] as $nivel) {
            Schema::dropIfExists('configuracion_tpv_herramientas_'.$nivel);
            Schema::dropIfExists('configuracion_tpv_atributos_'.$nivel);
            Schema::dropIfExists('configuracion_tpv_'.$nivel);
        }

        Schema::table('terminales', function (Blueprint $table): void {
            $table->dropUnique('terminales_tenant_id_criterio_tpv');
        });
    }
};
