<?php

declare(strict_types=1);

namespace Tests\Feature\Caja;

use App\Modules\Configuracion\Models\ConfiguracionTenant;
use App\Modules\Nucleo\Database\Seeders\NucleoRolesPermisosSeeder;
use App\Modules\Nucleo\Models\MetodoPago;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Tpv\Models\CajaCierreMetodo;
use App\Modules\Tpv\Models\CajaSesion;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

final class CortesCajaTest extends TestCase
{
    use RefreshDatabase;

    private const RUTA = '/api/v1/caja/cortes';

    public function test_el_listado_encuentra_cortes_por_folio_y_estado(): void
    {
        $usuario = $this->usuario();
        $caja = $this->caja($usuario);
        $this->caja($usuario, ['folio' => 'CC-otro']);

        $this->getJson(self::RUTA.'?q=CC-tren&filtro_estado=cerrada')
            ->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $caja->ulid);
    }

    public function test_sin_ver_cortes_el_cajero_solo_ve_los_propios_y_no_los_de_otro_tenant(): void
    {
        $usuario = $this->usuario(admin: false);
        $caja = $this->caja($usuario);
        $par = Usuario::factory()->create(['tenant_id' => $usuario->tenant_id, 'sucursal_id' => $usuario->sucursal_id]);
        $ajena = $this->caja($par, ['folio' => 'CC-ajeno']);
        $externa = $this->caja(Usuario::factory()->create(), ['folio' => 'CC-externo']);

        $this->getJson(self::RUTA)->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $caja->ulid);
        $this->getJson(self::RUTA.'/'.$ajena->ulid)->assertNotFound();
        $this->getJson(self::RUTA.'/'.$externa->ulid)->assertNotFound();
    }

    public function test_detalle_reune_las_secciones_del_corte(): void
    {
        $caja = $this->caja($this->usuario());
        $this->getJson(self::RUTA.'/'.$caja->ulid)->assertOk()->assertJsonStructure(['data' => [
            'id', 'metodos', 'movimientos', 'ventas', 'gastos', 'retiros_depositos', 'devoluciones_abonos',
        ]]);
    }

    public function test_el_cierre_ciego_oculta_el_esperado_y_el_filtro_de_diferencia_al_cajero(): void
    {
        $usuario = $this->usuario(admin: false);
        $caja = $this->caja($usuario);
        ConfiguracionTenant::sinTenant()->where('tenant_id', $usuario->tenant_id)->update(['cierre_ciego' => true]);

        $this->getJson(self::RUTA)->assertOk()->assertJsonMissingPath('data.0.diferencia');
        $this->getJson(self::RUTA.'/'.$caja->ulid)->assertOk()->assertJsonMissingPath('data.total_teorico');
        $this->getJson(self::RUTA.'?filtro_con_diferencia=1')->assertOk()->assertJsonCount(1, 'data');
    }

    public function test_concilia_tarjeta_dos_veces_sin_sobrescribir_el_contado_y_sale_del_filtro(): void
    {
        $usuario = $this->usuario();
        $caja = $this->caja($usuario);
        $metodo = $this->metodo($caja);
        $this->getJson(self::RUTA.'?filtro_por_conciliar=1')->assertOk()->assertJsonCount(1, 'data');

        $ruta = self::RUTA.'/'.$caja->ulid.'/conciliar';
        $this->postJson($ruta, ['metodo_pago_id' => $metodo->metodo_pago_id, 'monto' => '42.00', 'nota' => 'Banco'])
            ->assertOk()->assertJsonPath('data.monto_conciliado', '42.00');
        $this->postJson($ruta, ['metodo_pago_id' => $metodo->metodo_pago_id, 'monto' => '46.00'])
            ->assertOk()->assertJsonPath('data.monto_conciliado', '46.00');
        $this->assertSame('45.00', $metodo->fresh()->monto_contado);
        $this->getJson(self::RUTA.'?filtro_por_conciliar=1')->assertOk()->assertJsonCount(0, 'data');
    }

    public function test_conciliar_rechaza_efectivo_y_caja_abierta(): void
    {
        $usuario = $this->usuario();
        $cerrada = $this->caja($usuario);
        $efectivo = $this->metodo($cerrada, 'efectivo');
        $abierta = $this->caja($usuario, ['estado' => 'abierta', 'folio' => 'CC-abierta']);
        $tarjeta = $this->metodo($abierta);

        foreach ([[$cerrada, $efectivo, 'metodo_efectivo'], [$abierta, $tarjeta, 'caja_abierta']] as [$caja, $metodo, $motivo]) {
            $this->postJson(self::RUTA.'/'.$caja->ulid.'/conciliar', ['metodo_pago_id' => $metodo->metodo_pago_id, 'monto' => '40.00'])
                ->assertUnprocessable()->assertJsonPath('error_code', 'corte_no_conciliable')->assertJsonPath('motivo', $motivo);
        }
    }

    public function test_marca_la_revision_con_nota_y_conserva_el_cierre(): void
    {
        $usuario = $this->usuario();
        $caja = $this->caja($usuario);
        $this->postJson(self::RUTA.'/'.$caja->ulid.'/revisar', ['nota' => 'Diferencia explicada'])
            ->assertOk()->assertJsonPath('data.nota_revision', 'Diferencia explicada');
        $this->assertSame($usuario->id, $caja->fresh()->revisado_por);
        $this->assertSame('15.00', $caja->fresh()->monto_cierre);
    }

    public function test_aplica_filtros_de_fecha_terminal_cajero_sucursal_y_diferencia(): void
    {
        $usuario = $this->usuario();
        $corte = $this->caja($usuario, ['fecha_operativa' => '2026-12-07', 'diferencia' => '5.00']);
        $sucursal = Sucursal::factory()->create(['tenant_id' => $usuario->tenant_id]);
        $cajero = Usuario::factory()->create(['tenant_id' => $usuario->tenant_id, 'sucursal_id' => $sucursal->id]);
        $this->caja($cajero, ['fecha_operativa' => '2026-12-08', 'folio' => 'CC-otra']);
        foreach ([
            ['filtro_fecha_operativa_desde' => '2026-12-07', 'filtro_fecha_operativa_hasta' => '2026-12-07'],
            ['filtro_usuario_id' => $usuario->id],
            ['filtro_terminal_id' => $corte->terminal_id],
            ['filtro_sucursal_id' => $usuario->sucursal_id],
            ['filtro_con_diferencia' => 1],
        ] as $filtro) {
            $this->getJson(self::RUTA.'?'.http_build_query($filtro))
                ->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $corte->ulid);
        }
    }

    public function test_csv_oculta_las_columnas_de_esperado_y_respeta_la_busqueda(): void
    {
        $usuario = $this->usuario(admin: false);
        $this->caja($usuario);
        $this->caja($usuario, ['folio' => 'CC-otra']);
        ConfiguracionTenant::sinTenant()->where('tenant_id', $usuario->tenant_id)->update(['cierre_ciego' => true]);

        $respuesta = $this->get(self::RUTA.'/csv?q=CC-tren')->assertOk();
        $csv = file_get_contents($respuesta->baseResponse->getFile()->getPathname());
        $this->assertStringContainsString('CC-tren', $csv);
        $this->assertStringNotContainsString('CC-otra', $csv);
        $this->assertStringNotContainsString('total_teorico', $csv);
        $this->assertStringNotContainsString('diferencia', $csv);
    }

    public function test_cierre_ciego_con_ver_esperado_conserva_diferencias_en_historial_detalle_y_csv(): void
    {
        $usuario = $this->usuario();
        $caja = $this->caja($usuario, ['diferencia' => '5.00']);
        $this->metodo($caja);
        ConfiguracionTenant::sinTenant()->where('tenant_id', $usuario->tenant_id)->update(['cierre_ciego' => true]);

        $this->getJson(self::RUTA.'?filtro_con_diferencia=1')->assertOk()->assertJsonPath('data.0.diferencia', '5.00');
        $this->getJson(self::RUTA.'/'.$caja->ulid)->assertOk()
            ->assertJsonPath('data.total_teorico', '15.00')->assertJsonPath('data.metodos.0.total_teorico', '40.00');

        $respuesta = $this->get(self::RUTA.'/csv')->assertOk();
        $csv = file_get_contents($respuesta->baseResponse->getFile()->getPathname());
        $this->assertStringContainsString('total_teorico', $csv);
        $this->assertStringContainsString('diferencia', $csv);
    }

    private function usuario(bool $admin = true): Usuario
    {
        $this->seed(NucleoRolesPermisosSeeder::class);
        $usuario = ($admin ? Usuario::factory()->admin() : Usuario::factory()->vendedor())->create();
        if ($admin) {
            $usuario->forceFill(['two_factor_confirmed_at' => now()])->save();
        }
        $this->actingAs($usuario);

        return $usuario;
    }

    private function caja(Usuario $usuario, array $atributos = []): CajaSesion
    {
        return CajaSesion::factory()->create($atributos + [
            'usuario_id' => $usuario->id, 'sucursal_id' => $usuario->sucursal_id, 'folio' => 'CC-tren',
            'estado' => 'cerrada', 'monto_cierre' => '15.00', 'diferencia' => '0.00', 'total_teorico' => '15.00',
        ]);
    }

    private function metodo(CajaSesion $caja, string $tipo = 'tarjeta'): CajaCierreMetodo
    {
        $metodo = MetodoPago::factory()->create(['tenant_id' => $caja->sucursal->tenant_id, 'tipo' => $tipo]);

        return CajaCierreMetodo::factory()->create([
            'caja_sesion_id' => $caja->id, 'metodo_pago_id' => $metodo->id,
            'total_teorico' => '40.00', 'monto_contado' => '45.00', 'diferencia' => '5.00',
        ]);
    }
}
