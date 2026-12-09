<?php

declare(strict_types=1);

namespace Tests\Feature\Gastos;

use App\Aplicacion\Caja\AbrirCaja;
use App\Aplicacion\Caja\CerrarCaja;
use App\Modules\Gastos\Models\Gasto;
use App\Modules\Gastos\Models\GastoCategoria;
use App\Modules\Nucleo\Database\Seeders\NucleoRolesPermisosSeeder;
use App\Modules\Nucleo\Models\Permiso;
use App\Modules\Nucleo\Models\Rol;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Terminal;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Support\MetodoEfectivo;
use App\Modules\Tpv\Dtos\AbrirCajaDto;
use App\Modules\Tpv\Models\CajaSesion;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Tests\TestCase;

final class GastosTrenITest extends TestCase
{
    use RefreshDatabase;

    private const RUTA = '/api/v1/gastos';

    public function test_si_falta_la_categoria_el_gasto_queda_en_otros(): void
    {
        $this->abrir();

        $this->postJson(self::RUTA, ['descripcion' => 'Luz', 'monto' => '5.00'])
            ->assertCreated()->assertJsonPath('data.categoria_nombre', 'Otros');
    }

    public function test_dos_gastos_sin_categoria_crean_otros_una_sola_vez(): void
    {
        $this->abrir();

        foreach (['Luz', 'Agua'] as $descripcion) {
            $this->postJson(self::RUTA, compact('descripcion') + ['monto' => '5.00'])->assertCreated();
        }

        $this->assertDatabaseCount('gasto_categorias', 1);
        $otros = DB::table('gasto_categorias')->where('nombre', 'Otros')->sole();
        $this->assertTrue((bool) $otros->es_sistema);
        $this->assertSame(2, DB::table('gastos')->where('categoria_id', $otros->id)->count());
    }

    public function test_rechaza_una_categoria_inactiva_o_de_otro_tenant(): void
    {
        $caja = $this->abrir();
        $otro = Usuario::factory()->create();
        $tenant = $caja->sucursal->tenant_id;
        $inactiva = DB::table('gasto_categorias')->insertGetId(['tenant_id' => $tenant, 'nombre' => 'Inactiva', 'activo' => false]);
        $ajena = DB::table('gasto_categorias')->insertGetId(['tenant_id' => $otro->tenant_id, 'nombre' => 'Ajena', 'activo' => true]);

        foreach ([$inactiva, $ajena] as $categoria) {
            $this->postJson(self::RUTA, ['descripcion' => 'Luz', 'monto' => '5.00', 'categoria_id' => $categoria])
                ->assertUnprocessable()->assertJsonValidationErrors('categoria_id');
        }
        $this->assertDatabaseCount('gastos', 0);
    }

    public function test_un_gasto_mayor_al_efectivo_no_cambia_el_libro(): void
    {
        $this->abrir();
        $this->postJson(self::RUTA, ['descripcion' => 'Luz', 'monto' => '100.01'])
            ->assertUnprocessable()->assertJsonPath('error_code', 'no_hay_efectivo_suficiente');
        $this->assertDatabaseCount('gastos', 0);
        $this->assertDatabaseMissing('caja_movimientos', ['tipo' => 'gasto']);
    }

    public function test_anular_un_gasto_abierto_reintegra_el_efectivo_y_lo_excluye_del_listado_activo(): void
    {
        $caja = $this->abrir();
        $id = $this->postJson(self::RUTA, ['descripcion' => 'Luz', 'monto' => '25.00'])->assertCreated()->json('data.id');

        $this->postJson(self::RUTA.'/'.$id.'/anular', ['motivo' => 'Duplicado'])
            ->assertOk()->assertJsonPath('data.estado', 'anulado');
        $this->assertDatabaseHas('caja_movimientos', ['caja_sesion_id' => $caja->id, 'tipo' => 'reverso', 'monto' => 25]);
        $this->assertSame('100.00', $caja->fresh()->saldo_teorico);
        $this->getJson(self::RUTA)->assertOk()->assertJsonCount(0, 'data');
        $this->getJson(self::RUTA.'?filtro_estado=anulado')->assertOk()->assertJsonPath('data.0.id', $id);
    }

    public function test_anular_gasto_con_caja_cerrada_se_rechaza(): void
    {
        $caja = $this->abrir();
        $id = $this->postJson(self::RUTA, ['descripcion' => 'Luz', 'monto' => '25.00'])->assertCreated()->json('data.id');
        app(CerrarCaja::class)->ejecutar($caja, [['metodo_pago_id' => MetodoEfectivo::id(), 'monto' => 75]]);

        $this->postJson(self::RUTA.'/'.$id.'/anular', ['motivo' => 'Duplicado'])
            ->assertUnprocessable()->assertJsonPath('error_code', 'gasto_no_anulable');
        $this->assertDatabaseMissing('caja_movimientos', ['tipo' => 'reverso']);
    }

    public function test_otros_no_se_desactiva_y_una_categoria_en_uso_no_se_borra(): void
    {
        $caja = $this->abrir();
        $this->postJson(self::RUTA, ['descripcion' => 'Luz', 'monto' => '5.00'])->assertCreated();
        $otros = DB::table('gasto_categorias')->where('nombre', 'Otros')->sole();
        $categoria = DB::table('gasto_categorias')->insertGetId(['tenant_id' => $caja->sucursal->tenant_id, 'nombre' => 'Renta']);
        $this->postJson(self::RUTA, ['descripcion' => 'Renta', 'monto' => '5.00', 'categoria_id' => $categoria])->assertCreated();

        $this->putJson(self::RUTA.'/categorias/'.$otros->id, ['nombre' => 'Otros', 'activo' => false, 'orden' => 8])
            ->assertUnprocessable()->assertJsonPath('error_code', 'categoria_gasto_protegida');
        $this->deleteJson(self::RUTA.'/categorias/'.$categoria)
            ->assertUnprocessable()->assertJsonPath('error_code', 'categoria_gasto_protegida');
    }

    public function test_exporta_el_mismo_listado_filtrado_a_csv(): void
    {
        $caja = $this->abrir();
        $id = $this->postJson(self::RUTA, ['descripcion' => 'Gasto de luz', 'monto' => '5.00'])->assertCreated()->json('data.id');
        $this->postJson(self::RUTA, ['descripcion' => 'Gasto de agua', 'monto' => '7.00'])->assertCreated();
        $categoria = DB::table('gasto_categorias')->where('nombre', 'Otros')->value('id');
        $filtros = http_build_query(['caja_sesion_id' => $caja->ulid, 'filtro_categoria_id' => $categoria, 'filtro_usuario_id' => $caja->usuario_id, 'q' => 'luz']);
        $this->getJson(self::RUTA.'?'.$filtros)->assertOk()->assertJsonPath('data.0.id', $id)->assertJsonCount(1, 'data');

        $respuesta = $this->get(self::RUTA.'/csv?'.$filtros)->assertOk();
        $csv = file_get_contents($respuesta->baseResponse->getFile()->getPathname());
        $this->assertStringContainsString('Gasto de luz', $csv);
        $this->assertStringNotContainsString('Gasto de agua', $csv);
    }

    public function test_inicio_omite_los_gastos_anulados(): void
    {
        $caja = $this->abrir();
        Gasto::factory()->create(['caja_sesion_id' => $caja->id, 'monto' => '20.00', 'fecha' => now(), 'estado' => 'anulado']);
        Gasto::factory()->create(['caja_sesion_id' => $caja->id, 'monto' => '5.00', 'fecha' => now()]);

        $this->getJson('/api/v1/inicio/resumen')->assertOk()->assertJsonPath('data.gastos_hoy', '5.00');
    }

    public function test_la_migracion_asigna_otros_del_tenant_a_gastos_previos(): void
    {
        $caja = $this->abrir();
        $migracion = require base_path('app/Modules/Gastos/Database/Migrations/2026_12_09_000003_agregar_categorias_a_gastos.php');
        $migracion->down();
        DB::table('gastos')->insert([
            'ulid' => (string) Str::ulid(),
            'caja_sesion_id' => $caja->id,
            'sucursal_id' => $caja->sucursal_id,
            'usuario_id' => $caja->usuario_id,
            'descripcion' => 'Anterior a I3',
            'monto' => '10.00',
        ]);

        $migracion->up();

        $otros = DB::table('gasto_categorias')->where('tenant_id', $caja->sucursal->tenant_id)->where('nombre', 'Otros')->sole();
        $this->assertDatabaseHas('gastos', ['descripcion' => 'Anterior a I3', 'categoria_id' => $otros->id]);
        $this->assertFalse(Schema::getColumns('gastos')[array_search('categoria_id', Schema::getColumnListing('gastos'), true)]['nullable']);
    }

    public function test_caja_de_factory_acepta_gasto_dentro_del_fondo_y_rechaza_el_que_lo_excede(): void
    {
        $this->seed(NucleoRolesPermisosSeeder::class);
        $usuario = Usuario::factory()->admin()->create();
        $usuario->forceFill(['two_factor_confirmed_at' => now()])->save();
        $terminal = Terminal::factory()->create(['sucursal_id' => $usuario->sucursal_id]);
        $caja = CajaSesion::factory()->create([
            'terminal_id' => $terminal->id, 'sucursal_id' => $usuario->sucursal_id, 'usuario_id' => $usuario->id,
            'monto_apertura' => '50.00', 'estado' => 'abierta',
        ]);
        $this->actingAs($usuario);
        $this->seleccionarTerminalParaPrueba($terminal->id);
        $this->assertDatabaseMissing('caja_movimientos', ['caja_sesion_id' => $caja->id]);
        $this->postJson(self::RUTA, ['descripcion' => 'Excede el fondo', 'monto' => '60.00'])
            ->assertUnprocessable()->assertJsonPath('error_code', 'no_hay_efectivo_suficiente');
        $this->assertDatabaseMissing('caja_movimientos', ['caja_sesion_id' => $caja->id]);
        $this->postJson(self::RUTA, ['descripcion' => 'Dentro del fondo', 'monto' => '30.00'])->assertCreated();
        $this->assertDatabaseHas('caja_movimientos', ['caja_sesion_id' => $caja->id, 'tipo' => 'saldo_inicial', 'monto' => 50]);
        $this->assertSame('20.00', $caja->fresh()->saldo_teorico);
    }

    public function test_filtra_categoria_usuario_y_sucursal_sin_ampliar_el_alcance(): void
    {
        $caja = $this->abrir();
        $propio = $this->postJson(self::RUTA, ['descripcion' => 'Luz', 'monto' => '5.00'])->assertCreated()->json('data');
        $sucursal = Sucursal::factory()->create(['tenant_id' => $caja->sucursal->tenant_id]);
        $vendedor = Usuario::factory()->vendedor()->create(['tenant_id' => $caja->sucursal->tenant_id, 'sucursal_id' => $sucursal->id]);
        $categoria = GastoCategoria::factory()->create(['tenant_id' => $caja->sucursal->tenant_id]);
        $ajeno = Gasto::factory()->create([
            'sucursal_id' => $sucursal->id, 'usuario_id' => $vendedor->id, 'categoria_id' => $categoria->id,
        ]);
        foreach (['categoria_id' => $propio['categoria_id'], 'usuario_id' => $caja->usuario_id, 'sucursal_id' => $caja->sucursal_id] as $filtro => $valor) {
            $this->getJson(self::RUTA.'?filtro_'.$filtro.'='.$valor)
                ->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $propio['id']);
        }
        $rol = Rol::factory()->create(['tenant_id' => $caja->sucursal->tenant_id]);
        $rol->permisos()->attach(Permiso::query()->where('nombre', 'gastos.ver')->sole()->id);
        $vendedor->roles()->attach($rol);
        $this->actingAs($vendedor)->getJson(self::RUTA.'?filtro_sucursal_id='.$caja->sucursal_id)
            ->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $ajeno->ulid);
    }

    public function test_un_cajero_que_puede_registrar_gastos_puede_consultar_las_categorias_activas(): void
    {
        $caja = $this->abrir();
        $tenant = $caja->sucursal->tenant_id;
        GastoCategoria::factory()->create(['tenant_id' => $tenant, 'nombre' => 'Renta']);
        GastoCategoria::factory()->create(['tenant_id' => $tenant, 'activo' => false]);
        $vendedor = Usuario::factory()->vendedor()->create(['tenant_id' => $tenant, 'sucursal_id' => $caja->sucursal_id]);

        $this->actingAs($vendedor)->getJson(self::RUTA.'/categorias/opciones')
            ->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.nombre', 'Renta');
        $this->getJson(self::RUTA)->assertForbidden();
    }

    public function test_crear_gasto_en_el_modelo_sin_categoria_asigna_otros_de_su_sucursal(): void
    {
        $caja = $this->abrir();

        $gasto = Gasto::create([
            'caja_sesion_id' => $caja->id,
            'sucursal_id' => $caja->sucursal_id,
            'usuario_id' => $caja->usuario_id,
            'descripcion' => 'Luz',
            'monto' => '15.00',
        ]);

        $this->assertDatabaseHas('gasto_categorias', [
            'id' => $gasto->categoria_id, 'tenant_id' => $caja->sucursal->tenant_id, 'nombre' => 'Otros', 'es_sistema' => true,
        ]);
    }

    private function abrir(): CajaSesion
    {
        $this->seed(NucleoRolesPermisosSeeder::class);
        $usuario = Usuario::factory()->admin()->create();
        $usuario->forceFill(['two_factor_confirmed_at' => now()])->save();
        $terminal = Terminal::factory()->create(['sucursal_id' => $usuario->sucursal_id]);
        $this->actingAs($usuario);
        $this->seleccionarTerminalParaPrueba($terminal->id);

        return app(AbrirCaja::class)->ejecutar(new AbrirCajaDto(100), $usuario, $terminal);
    }
}
