<?php

declare(strict_types=1);

namespace Tests\Feature\Caja;

use App\Aplicacion\Caja\AbrirCaja;
use App\Modules\Configuracion\Models\ConfiguracionTenant;
use App\Modules\Nucleo\Database\Seeders\NucleoRolesPermisosSeeder;
use App\Modules\Nucleo\Models\Tenant;
use App\Modules\Nucleo\Models\Terminal;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Support\MetodoEfectivo;
use App\Modules\Tpv\Dtos\AbrirCajaDto;
use App\Modules\Tpv\Models\CajaSesion;
use App\Modules\Tpv\Models\MovimientoEfectivo;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\TestCase;

final class MovimientoEfectivoTest extends TestCase
{
    use RefreshDatabase;

    private const RUTA = '/api/v1/caja/movimientos-efectivo';

    public function test_retiro_y_deposito_ajustan_el_saldo_y_el_retiro_se_repite_con_la_misma_llave(): void
    {
        $caja = $this->abrir(admin: true);
        $llave = ['Idempotency-Key' => (string) Str::ulid()];
        $datos = ['tipo' => 'retiro', 'monto' => '25.00', 'motivo' => 'Retiro a la bóveda'];
        $primera = $this->postJson(self::RUTA, $datos, $llave)->assertCreated()
            ->assertJsonPath('data.monto', '25.00')->json();
        $this->postJson(self::RUTA, $datos, $llave)->assertCreated()->assertExactJson($primera);
        $this->postJson(self::RUTA, ['tipo' => 'deposito', 'monto' => '10.00', 'motivo' => 'Cambio para caja'])
            ->assertCreated();

        $this->assertSame('85.00', $caja->refresh()->saldo_teorico);
        $this->assertDatabaseHas('caja_movimientos', ['caja_sesion_id' => $caja->id, 'tipo' => 'retiro', 'monto' => -25, 'saldo_antes' => 100, 'saldo_despues' => 75]);
        $this->assertDatabaseHas('caja_sesion_saldos', ['caja_sesion_id' => $caja->id, 'metodo_pago_id' => MetodoEfectivo::id(), 'saldo_teorico' => 85]);
        $this->assertDatabaseCount('movimientos_efectivo', 2);
    }

    public function test_exige_supervisor_a_quien_no_tiene_permiso_para_retirar(): void
    {
        $caja = $this->abrir(admin: false, ciego: true);
        $this->postJson(self::RUTA, ['tipo' => 'retiro', 'monto' => '125.00', 'motivo' => 'Apertura de bóveda'])
            ->assertForbidden()->assertJsonPath('error_code', 'supervisor_requerido')
            ->assertJsonPath('accion', 'caja.movimiento_efectivo');
        $this->assertSame('100.00', $caja->refresh()->saldo_teorico);
    }

    public function test_anular_registra_reverso_y_restaura_la_proyeccion(): void
    {
        $caja = $this->abrir(admin: true);
        $id = $this->postJson(self::RUTA, ['tipo' => 'retiro', 'monto' => '25.00', 'motivo' => 'A la bóveda'])
            ->assertCreated()->json('data.id');
        $this->postJson(self::RUTA.'/'.$id.'/anular', ['motivo' => 'Se devolvió a caja'])
            ->assertOk()->assertJsonPath('data.estado', 'anulado');
        $this->assertDatabaseHas('caja_movimientos', ['caja_sesion_id' => $caja->id, 'tipo' => 'retiro', 'monto' => -25]);
        $this->assertDatabaseHas('caja_movimientos', ['caja_sesion_id' => $caja->id, 'tipo' => 'reverso', 'monto' => 25, 'saldo_antes' => 75, 'saldo_despues' => 100]);
        $this->assertSame('100.00', $caja->refresh()->saldo_teorico);
    }

    public function test_retiro_superior_al_efectivo_no_escribe_en_el_libro(): void
    {
        $caja = $this->abrir(admin: true);
        $this->postJson(self::RUTA, ['tipo' => 'retiro', 'monto' => '100.01', 'motivo' => 'Retiro a la bóveda'])
            ->assertUnprocessable()->assertJsonPath('error_code', 'no_hay_efectivo_suficiente');
        $this->assertSame('100.00', $caja->refresh()->saldo_teorico);
        $this->assertDatabaseCount('movimientos_efectivo', 0);
        $this->assertDatabaseMissing('caja_movimientos', ['caja_sesion_id' => $caja->id, 'tipo' => 'retiro']);
    }

    public function test_una_caja_cerrada_impide_anular_el_movimiento(): void
    {
        $caja = $this->abrir(admin: true);
        $id = $this->postJson(self::RUTA, ['tipo' => 'retiro', 'monto' => '12.00', 'motivo' => 'A la bóveda'])
            ->assertCreated()->json('data.id');
        $this->patchJson('/api/v1/caja/'.$caja->ulid.'/cerrar', [
            'conteos' => [['metodo_pago_id' => MetodoEfectivo::id(), 'monto' => 88]],
        ])->assertOk();
        $this->postJson(self::RUTA.'/'.$id.'/anular', ['motivo' => 'Consulta posterior'])
            ->assertUnprocessable()->assertJsonPath('error_code', 'movimiento_no_anulable')
            ->assertJsonPath('motivo', 'caja_cerrada');
        $this->assertDatabaseMissing('caja_movimientos', ['caja_sesion_id' => $caja->id, 'tipo' => 'reverso']);
    }

    public function test_el_resumen_y_el_corte_publican_retiros_y_depositos(): void
    {
        $caja = $this->abrir(admin: true);
        $this->getJson('/api/v1/caja/actual')->assertOk()
            ->assertJsonPath('meta.resumen.total_retiros', '0.00');
        $this->postJson(self::RUTA, ['tipo' => 'retiro', 'monto' => '12.00', 'motivo' => 'A la bóveda'])->assertCreated();
        $this->postJson(self::RUTA, ['tipo' => 'deposito', 'monto' => '2.00', 'motivo' => 'Monedas'])->assertCreated();
        $this->getJson('/api/v1/caja/actual')->assertOk()
            ->assertJsonPath('meta.resumen.total_retiros', '12.00')
            ->assertJsonPath('meta.resumen.total_depositos', '2.00');
        $this->patchJson('/api/v1/caja/'.$caja->ulid.'/cerrar', [
            'conteos' => [['metodo_pago_id' => MetodoEfectivo::id(), 'monto' => 90]],
        ])->assertOk()->assertJsonPath('data.diferencia', '0.00')
            ->assertJsonPath('desglose.total_retiros', '12.00');
        $this->getJson('/api/v1/caja/'.$caja->ulid.'/impreso')->assertOk()
            ->assertJsonPath('data.totales.total_depositos', '2.00');
    }

    public function test_el_cierre_ciego_no_publica_totales_de_efectivo(): void
    {
        $caja = $this->abrir(admin: false, ciego: true);
        $this->getJson('/api/v1/caja/actual')->assertOk()
            ->assertJsonStructure(['meta' => ['resumen' => ['total_retiros', 'total_depositos']]])
            ->assertJsonPath('meta.resumen.total_retiros', null)
            ->assertJsonPath('meta.resumen.total_depositos', null);
        $this->patchJson('/api/v1/caja/'.$caja->ulid.'/cerrar', [
            'conteos' => [['metodo_pago_id' => MetodoEfectivo::id(), 'monto' => 100]],
        ])->assertOk()->assertJsonPath('desglose.total_retiros', null);
        $this->getJson('/api/v1/caja/'.$caja->ulid.'/impreso')->assertOk()
            ->assertJsonMissingPath('data.totales.total_retiros')->assertJsonMissingPath('data.totales.total_depositos');
    }

    public function test_lista_por_caja_y_aisla_el_detalle_y_la_anulacion_por_sucursal_y_tenant(): void
    {
        $caja = $this->abrir(admin: true);
        $usuario = auth()->user();
        $secretos = [
            MovimientoEfectivo::factory()->create(['tenant_id' => $usuario->tenant_id]),
            MovimientoEfectivo::factory()->create(['tenant_id' => Tenant::factory()->create()->id]),
        ];

        $id = $this->postJson(self::RUTA, ['tipo' => 'deposito', 'monto' => '12.00', 'motivo' => 'Monedas'])
            ->assertCreated()->json('data.id');
        $this->getJson(self::RUTA.'?caja_sesion_id='.$caja->ulid)->assertOk()
            ->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $id);
        $this->getJson(self::RUTA.'/'.$id)->assertOk()->assertJsonPath('data.monto', '12.00')
            ->assertJsonPath('data.impreso.monto', '12.00');
        foreach ($secretos as $ajeno) {
            $this->getJson(self::RUTA.'/'.$ajeno->ulid)->assertNotFound();
            $this->postJson(self::RUTA.'/'.$ajeno->ulid.'/anular', ['motivo' => 'Fuera de sucursal'])->assertNotFound();
        }
    }

    public function test_el_tope_en_cierre_ciego_oculta_el_saldo_aun_con_permiso_de_esperado(): void
    {
        $this->abrir(admin: true, ciego: true);
        $this->postJson(self::RUTA, ['tipo' => 'retiro', 'monto' => '125.00', 'motivo' => 'Apertura de bóveda'])
            ->assertUnprocessable()->assertJsonPath('error_code', 'no_hay_efectivo_suficiente')
            ->assertJsonMissingPath('saldo_efectivo');
    }

    public function test_anular_un_deposito_sin_efectivo_rechaza_sin_cambiar_el_libro(): void
    {
        $caja = $this->abrir(admin: true, ciego: true);
        $id = $this->postJson(self::RUTA, ['tipo' => 'deposito', 'monto' => '100.00', 'motivo' => 'Fondo adicional'])
            ->assertCreated()->json('data.id');
        $this->postJson(self::RUTA, ['tipo' => 'retiro', 'monto' => '200.00', 'motivo' => 'A la bóveda'])->assertCreated();
        $antes = DB::table('caja_movimientos')->where('caja_sesion_id', $caja->id)->orderBy('id')->get()->all();

        $respuesta = $this->postJson(self::RUTA.'/'.$id.'/anular', ['motivo' => 'Depósito equivocado'])
            ->assertUnprocessable()->assertJsonPath('error_code', 'no_hay_efectivo_suficiente');

        $respuesta->assertJsonMissingPath('saldo_efectivo');
        $this->assertEquals($antes, DB::table('caja_movimientos')->where('caja_sesion_id', $caja->id)->orderBy('id')->get()->all());
        $this->assertDatabaseHas('movimientos_efectivo', ['ulid' => $id, 'estado' => 'activo']);
    }

    public function test_retiro_inicia_el_libro_de_una_caja_creada_sin_asiento_de_apertura(): void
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

        $this->postJson(self::RUTA, ['tipo' => 'retiro', 'monto' => '30.00', 'motivo' => 'Resguardo'])->assertCreated();
        $this->assertDatabaseHas('caja_movimientos', ['caja_sesion_id' => $caja->id, 'tipo' => 'saldo_inicial', 'monto' => 50]);
        $this->assertSame('20.00', $caja->fresh()->saldo_teorico);
    }

    private function abrir(bool $admin, bool $ciego = false): CajaSesion
    {
        $this->seed(NucleoRolesPermisosSeeder::class);
        $usuario = ($admin ? Usuario::factory()->admin() : Usuario::factory()->vendedor())->create();
        $terminal = Terminal::factory()->create(['sucursal_id' => $usuario->sucursal_id]);
        if ($admin) {
            $usuario->forceFill(['two_factor_confirmed_at' => now()])->save();
        }
        $this->actingAs($usuario);
        $this->seleccionarTerminalParaPrueba($terminal->id);
        ConfiguracionTenant::sinTenant()->where('tenant_id', $usuario->tenant_id)->update(['cierre_ciego' => $ciego]);

        return app(AbrirCaja::class)->ejecutar(new AbrirCajaDto(100), $usuario, $terminal);
    }
}
