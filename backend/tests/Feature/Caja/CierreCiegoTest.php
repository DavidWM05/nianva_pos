<?php

declare(strict_types=1);

namespace Tests\Feature\Caja;

use App\Aplicacion\Caja\AbrirCaja;
use App\Aplicacion\Caja\CerrarCaja;
use App\Modules\Configuracion\Models\ConfiguracionTenant;
use App\Modules\Nucleo\Database\Seeders\NucleoRolesPermisosSeeder;
use App\Modules\Nucleo\Models\Permiso;
use App\Modules\Nucleo\Models\Rol;
use App\Modules\Nucleo\Models\Terminal;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Support\MetodoEfectivo;
use App\Modules\Tpv\Dtos\AbrirCajaDto;
use App\Modules\Tpv\Models\CajaSesion;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

/**
 * D25: con el cierre ciego encendido, quien no tiene caja.ver_esperado no ve el esperado ni la
 * diferencia (ni las ventas del sistema, de las que se deduce) en ningún endpoint que los publica.
 * El servidor los sigue calculando y guardando.
 */
final class CierreCiegoTest extends TestCase
{
    use RefreshDatabase;

    /** Campos del esperado que el cajero no debe ver, por endpoint. */
    private const OCULTOS_CAJA = ['data.total_teorico', 'data.diferencia', 'data.total_ventas_sistema', 'data.metodos.0.total_teorico', 'data.metodos.0.diferencia'];

    private function cajero(bool $ciego, bool $verEsperado): Usuario
    {
        $this->seed(NucleoRolesPermisosSeeder::class);
        $usuario = Usuario::factory()->vendedor()->create();
        if ($verEsperado) {
            $rol = Rol::factory()->create(['tenant_id' => $usuario->tenant_id]);
            $rol->permisos()->attach(Permiso::query()->where('nombre', 'caja.ver_esperado')->firstOrFail());
            $usuario->roles()->attach($rol);
        }
        ConfiguracionTenant::sinTenant()->where('tenant_id', $usuario->tenant_id)->update(['cierre_ciego' => $ciego]);
        $this->actingAs($usuario);

        return $usuario;
    }

    /** Abre la caja de la terminal de la sesión con 100 de fondo. */
    private function abrir(Usuario $usuario): CajaSesion
    {
        $terminal = Terminal::factory()->create(['sucursal_id' => $usuario->sucursal_id]);
        $this->seleccionarTerminalParaPrueba($terminal->id);

        return app(AbrirCaja::class)->ejecutar(new AbrirCajaDto(100), $usuario, $terminal);
    }

    private function cerrar(CajaSesion $caja): TestResponse
    {
        return $this->patchJson('/api/v1/caja/'.$caja->ulid.'/cerrar', ['conteos' => [['metodo_pago_id' => MetodoEfectivo::id(), 'monto' => 100]]])->assertOk();
    }

    public function test_por_defecto_esta_apagado_y_el_permiso_es_del_admin_y_no_del_vendedor(): void
    {
        $this->seed(NucleoRolesPermisosSeeder::class);
        $admin = Usuario::factory()->admin()->create();
        $vendedor = Usuario::factory()->vendedor()->create(['tenant_id' => $admin->tenant_id]);

        $this->assertFalse(ConfiguracionTenant::sinTenant()->where('tenant_id', $admin->tenant_id)->firstOrFail()->cierre_ciego);
        $this->assertTrue($admin->tienePermiso('caja.ver_esperado'));
        $this->assertFalse($vendedor->tienePermiso('caja.ver_esperado'));
    }

    public function test_encendido_el_cajero_no_ve_el_esperado_en_caja_actual_cierre_ni_impreso(): void
    {
        $usuario = $this->cajero(ciego: true, verEsperado: false);
        $caja = $this->abrir($usuario);

        $this->getJson('/api/v1/caja/actual')->assertOk()
            ->assertJsonPath('data.id', $caja->ulid)
            ->assertJsonPath('meta.ver_esperado', false)
            ->assertJsonPath('meta.resumen.ventas_count', 0)
            ->assertJsonPath('meta.resumen.total_ventas', null)
            ->assertJsonPath('meta.resumen.metodos.0.metodo_pago_id', MetodoEfectivo::id())
            ->assertJsonMissingPath('meta.resumen.metodos.0.total_teorico');

        $cierre = $this->cerrar($caja)->assertJsonPath('data.estado', 'cerrada')
            ->assertJsonPath('data.monto_cierre', '100.00')
            ->assertJsonPath('data.metodos.0.monto_contado', '100.00');
        foreach (self::OCULTOS_CAJA as $campo) {
            $cierre->assertJsonMissingPath($campo);
        }

        $this->getJson('/api/v1/caja/'.$caja->ulid.'/impreso')->assertOk()
            ->assertJsonPath('data.totales.monto_contado', '100.00')
            ->assertJsonMissingPath('data.totales.total_teorico')
            ->assertJsonMissingPath('data.totales.diferencia')
            ->assertJsonPath('data.lineas.0.monto_contado', '100.00')
            ->assertJsonMissingPath('data.lineas.0.total_teorico')
            ->assertJsonMissingPath('data.lineas.0.diferencia');

        // Solo se oculta: el servidor lo calculó y lo guardó.
        $this->assertSame('100.00', (string) $caja->fresh()?->getAttribute('total_teorico'));
        $this->assertSame('0.00', (string) $caja->fresh()?->getAttribute('diferencia'));
    }

    public function test_con_ver_esperado_lo_ve_aunque_el_cierre_ciego_este_encendido(): void
    {
        $usuario = $this->cajero(ciego: true, verEsperado: true);
        $caja = $this->abrir($usuario);

        $this->getJson('/api/v1/caja/actual')->assertOk()
            ->assertJsonPath('meta.ver_esperado', true)
            ->assertJsonPath('meta.resumen.total_ventas', '0.00')
            ->assertJsonPath('meta.resumen.metodos.0.total_teorico', '100.00');
        $this->cerrar($caja)
            ->assertJsonPath('data.total_teorico', '100.00')
            ->assertJsonPath('data.diferencia', '0.00')
            ->assertJsonPath('data.metodos.0.total_teorico', '100.00');
        $this->getJson('/api/v1/caja/'.$caja->ulid.'/impreso')->assertOk()
            ->assertJsonPath('data.totales.total_teorico', '100.00')
            ->assertJsonPath('data.totales.diferencia', '0.00');
    }

    public function test_apagado_el_cajero_ve_el_esperado_como_hoy(): void
    {
        $usuario = $this->cajero(ciego: false, verEsperado: false);
        $caja = $this->abrir($usuario);

        $this->getJson('/api/v1/caja/actual')->assertOk()
            ->assertJsonPath('meta.ver_esperado', true)
            ->assertJsonPath('meta.resumen.metodos.0.total_teorico', '100.00');
        $this->cerrar($caja)->assertJsonPath('data.total_teorico', '100.00')->assertJsonPath('data.diferencia', '0.00');
        $this->getJson('/api/v1/caja/'.$caja->ulid.'/impreso')->assertOk()->assertJsonPath('data.totales.diferencia', '0.00');
    }

    public function test_el_consolidado_oculta_el_esperado_sin_el_permiso(): void
    {
        $this->seed(NucleoRolesPermisosSeeder::class);
        $usuario = Usuario::factory()->create();
        $usuario->forceFill(['two_factor_confirmed_at' => now()])->save();
        $rol = Rol::factory()->create(['tenant_id' => $usuario->tenant_id]);
        $rol->permisos()->attach(Permiso::query()->whereIn('nombre', ['caja.ver', 'caja.cerrar_remota'])->pluck('id'));
        $usuario->roles()->attach($rol);
        ConfiguracionTenant::sinTenant()->where('tenant_id', $usuario->tenant_id)->update(['cierre_ciego' => true]);
        $terminal = Terminal::factory()->create(['sucursal_id' => $usuario->sucursal_id]);
        $this->travelTo(CarbonImmutable::parse('2026-11-26T18:00:00Z'));
        $caja = app(AbrirCaja::class)->ejecutar(new AbrirCajaDto(100), $usuario, $terminal);
        app(CerrarCaja::class)->ejecutar($caja, [['metodo_pago_id' => MetodoEfectivo::id(), 'monto' => 101]]);
        $this->actingAs($usuario);

        $ocultos = ['data.total_teorico', 'data.diferencia', 'data.documentos.0.total_teorico', 'data.documentos.0.diferencia', 'data.documentos.0.cortes.0.total_teorico', 'data.documentos.0.cortes.0.diferencia'];
        $creado = $this->postJson('/api/v1/caja/consolidado', ['fecha_operativa' => '2026-11-26'])->assertCreated()->assertJsonPath('data.total_contado', '101.00');
        $consulta = $this->getJson('/api/v1/caja/consolidado?fecha_operativa=2026-11-26')->assertOk()->assertJsonPath('data.documentos.0.total_contado', '101.00');
        foreach ($ocultos as $campo) {
            $creado->assertJsonMissingPath($campo);
            $consulta->assertJsonMissingPath($campo);
        }

        $rol->permisos()->attach(Permiso::query()->where('nombre', 'caja.ver_esperado')->firstOrFail());
        $this->getJson('/api/v1/caja/consolidado?fecha_operativa=2026-11-26')->assertOk()
            ->assertJsonPath('data.diferencia', '1.00')
            ->assertJsonPath('data.documentos.0.cortes.0.total_teorico', '100.00');
    }

    public function test_la_configuracion_guarda_el_cierre_ciego(): void
    {
        $this->seed(NucleoRolesPermisosSeeder::class);
        $admin = Usuario::factory()->admin()->create();
        $admin->forceFill(['two_factor_confirmed_at' => now()])->save();
        $this->actingAs($admin);
        $base = ['moneda' => 'MXN', 'mostrar_rfc' => true, 'mostrar_telefono' => true, 'mostrar_correo' => true, 'backup_auto' => false, 'backup_frecuencia' => 'diario', 'codigo_barras_automatico' => false];

        $this->putJson('/api/v1/configuracion', [...$base, 'cierre_ciego' => true])->assertOk()->assertJsonPath('data.cierre_ciego', true);
        $this->putJson('/api/v1/configuracion', [...$base, 'cierre_ciego' => 'tal vez'])->assertUnprocessable()->assertJsonValidationErrors('cierre_ciego');
    }
}
