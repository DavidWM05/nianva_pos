<?php

declare(strict_types=1);

namespace Tests\Feature\Tpv;

use App\Modules\Configuracion\Models\ConfiguracionTenant;
use App\Modules\Crm\Models\Cliente;
use App\Modules\CuentasCobrar\Models\CuentaCobrar;
use App\Modules\Nucleo\Database\Seeders\NucleoRolesPermisosSeeder;
use App\Modules\Nucleo\Models\Usuario;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Tests\Support\PreparaNegocio;
use Tests\TestCase;

final class VentaAutorizacionesCreditoTest extends TestCase
{
    use PreparaNegocio;
    use RefreshDatabase;

    private const CABECERA = 'X-Autorizacion-Supervisor';

    private Usuario $supervisor;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(NucleoRolesPermisosSeeder::class);
        $this->prepararNegocio(['caja.ver', 'clientes.ver', 'clientes.editar', 'ventas.crear', 'ventas.credito', 'ventas.anular', 'ventas.ver', 'devoluciones.crear', 'cuentas_cobrar.registrar_abono']);
        $this->supervisor = Usuario::factory()->admin()->create([
            'tenant_id' => $this->tenant->id, 'sucursal_id' => $this->sucursal->id,
        ]);
        $this->supervisor->forceFill(['pin_caja_hash' => Hash::make('7049')])->save();
        ConfiguracionTenant::actual()->update(['margen_descuento_supervisor' => '5.00']);
        $this->actingAs($this->usuario);
        $this->seleccionarTerminalDeCaja();
    }

    /** @return array<string, mixed> */
    private function ventaDescontada(): array
    {
        return [
            'cliente_id' => $this->cliente->ulid,
            'items' => [['variante_id' => $this->variante->id, 'cantidad' => 1]],
            'pagos' => [['metodo_pago_id' => $this->metodoPago->id, 'monto' => 90]],
            'descuento_manual' => 10,
        ];
    }

    /** @param array<string, mixed> $datos */
    private function emitir(array $datos, string $accion = 'ventas.descuento', ?string $recurso = null): string
    {
        return (string) $this->postJson('/api/v1/autorizaciones', [
            'supervisor_id' => $this->supervisor->id,
            'pin' => '7049',
            'accion' => $accion,
            'recurso' => $recurso,
            'datos' => $datos,
        ])->assertCreated()->json('data.token');
    }

    public function test_publica_la_accion_de_supervisor_que_falta(): void
    {
        $this->postJson('/api/v1/ventas', $this->ventaDescontada())
            ->assertForbidden()->assertJsonPath('error_code', 'supervisor_requerido')
            ->assertJsonPath('accion', 'ventas.descuento');
    }

    public function test_rechaza_un_tercer_token_con_error_de_validacion(): void
    {
        $datos = $this->ventaDescontada();
        $tokens = [$this->emitir($datos), $this->emitir($datos), $this->emitir($datos)];

        $this->postJson('/api/v1/ventas', $datos, [self::CABECERA => implode(', ', $tokens)])
            ->assertUnprocessable()->assertJsonValidationErrors(self::CABECERA);
    }

    public function test_rechaza_dos_tokens_de_la_misma_accion_y_no_consume_ninguno(): void
    {
        $datos = $this->ventaDescontada();
        $tokens = [$this->emitir($datos), $this->emitir($datos)];

        $this->postJson('/api/v1/ventas', $datos, [self::CABECERA => implode(', ', $tokens)])
            ->assertForbidden()->assertJsonPath('error_code', 'supervisor_invalido');
        foreach ($tokens as $token) {
            $this->assertDatabaseHas('autorizaciones_supervisor', [
                'token_hash' => hash('sha256', $token), 'consumida_en' => null,
            ]);
        }
    }

    public function test_reintenta_con_descuento_y_credito_y_solo_la_venta_confirmada_consume_ambos(): void
    {
        $cliente = Cliente::factory()->create(['tenant_id' => $this->tenant->id]);
        $cliente->forceFill(['limite_credito' => 20])->save();
        $datos = array_replace($this->ventaDescontada(), [
            'cliente_id' => $cliente->ulid, 'pagos' => [], 'monto_credito' => 90,
        ]);

        $llave = ['Idempotency-Key' => (string) Str::ulid()];
        $this->postJson('/api/v1/ventas', $datos, $llave)->assertForbidden()
            ->assertJsonPath('error_code', 'supervisor_requerido')->assertJsonPath('accion', 'ventas.descuento');

        $descuento = $this->emitir($datos);
        $this->postJson('/api/v1/ventas', $datos, $llave + [self::CABECERA => $descuento])->assertForbidden()
            ->assertJsonPath('error_code', 'supervisor_requerido')->assertJsonPath('accion', 'ventas.credito_excedido')
            ->assertJsonPath('motivo', 'limite_credito_excedido');
        $this->assertDatabaseHas('autorizaciones_supervisor', [
            'token_hash' => hash('sha256', $descuento), 'consumida_en' => null,
        ]);

        $credito = $this->emitir($datos, 'ventas.credito_excedido');
        $this->postJson('/api/v1/ventas', $datos, $llave + [self::CABECERA => $descuento.', '.$credito])->assertCreated()
            ->assertJsonPath('data.monto_credito', '90.00')->assertJsonCount(0, 'data.metodos_pago');
        foreach ([$descuento, $credito] as $token) {
            $this->assertDatabaseMissing('autorizaciones_supervisor', [
                'token_hash' => hash('sha256', $token), 'consumida_en' => null,
            ]);
        }
        $this->assertDatabaseHas('cuentas_cobrar', ['cliente_id' => $cliente->id, 'saldo_pendiente' => 90]);
    }

    public function test_configura_credito_en_crm_y_consulta_disponible_desde_cuentas_por_cobrar(): void
    {
        $cliente = Cliente::factory()->create(['tenant_id' => $this->tenant->id]);
        $this->putJson('/api/v1/clientes/'.$cliente->ulid, [
            'nombre' => $cliente->nombre,
            'limite_credito' => '120.00',
            'dias_credito' => 7,
        ])->assertOk()->assertJsonPath('data.limite_credito', '120.00')->assertJsonPath('data.dias_credito', 7);

        $datos = $this->ventaDescontada();
        $datos['cliente_id'] = $cliente->ulid;
        $datos['descuento_manual'] = 0;
        $datos['pagos'][0]['monto'] = 30;
        $datos['monto_credito'] = 70;

        $this->postJson('/api/v1/ventas', $datos)->assertCreated()
            ->assertJsonPath('data.monto_credito', '70.00');
        $this->assertDatabaseHas('cuentas_cobrar', [
            'cliente_id' => $cliente->id, 'saldo_pendiente' => 70,
        ]);

        $cuenta = CuentaCobrar::query()->where('cliente_id', $cliente->id)->sole();
        $this->assertSame(now()->addDays(7)->toDateString(), $cuenta->fecha_vencimiento->toDateString());

        $this->getJson('/api/v1/cuentas-cobrar/clientes/'.$cliente->ulid.'/credito')->assertOk()
            ->assertJsonPath('data.credito_disponible', '50.00');
        $this->getJson('/api/v1/caja/actual')->assertOk()->assertJsonPath('meta.resumen.total_ventas', '30.00');
    }

    /** @return array{string, CuentaCobrar} */
    private function ventaFinanciada(): array
    {
        $cliente = Cliente::factory()->create(['tenant_id' => $this->tenant->id, 'limite_credito' => 300]);
        $id = $this->postJson('/api/v1/ventas', [
            'cliente_id' => $cliente->ulid,
            'items' => [['variante_id' => $this->variante->id, 'cantidad' => 1]],
            'pagos' => [['metodo_pago_id' => $this->metodoPago->id, 'monto' => 30]],
            'monto_credito' => 70,
        ])->assertCreated()->json('data.id');

        return [$id, CuentaCobrar::query()->where('cliente_id', $cliente->id)->sole()];
    }

    public function test_anula_la_cuenta_por_cobrar_si_la_venta_no_tiene_abonos(): void
    {
        [$venta, $cuenta] = $this->ventaFinanciada();
        $datos = ['motivo' => 'Duplicada'];
        $token = $this->emitir($datos, 'ventas.anular', $venta);

        $this->patchJson('/api/v1/ventas/'.$venta.'/anular', $datos, [self::CABECERA => $token])->assertOk();
        $this->assertSame('anulada', $cuenta->refresh()->estado);
    }

    public function test_rechaza_anular_una_venta_si_su_cuenta_tiene_abonos(): void
    {
        [$venta, $cuenta] = $this->ventaFinanciada();
        $this->postJson('/api/v1/cuentas-cobrar/'.$cuenta->ulid.'/abonos', [
            'metodo_pago_id' => $this->metodoPago->id, 'monto' => 20,
        ])->assertOk();
        $datos = ['motivo' => 'Duplicada'];
        $token = $this->emitir($datos, 'ventas.anular', $venta);

        $this->patchJson('/api/v1/ventas/'.$venta.'/anular', $datos, [self::CABECERA => $token])
            ->assertUnprocessable()->assertJsonPath('error_code', 'cuenta_con_abonos');
        $this->assertSame('50.00', $cuenta->refresh()->saldo_pendiente);
    }

    public function test_la_devolucion_reduce_primero_la_cuenta_y_solo_reembolsa_el_exceso(): void
    {
        [$venta, $cuenta] = $this->ventaFinanciada();
        $datos = [
            'venta_id' => $venta,
            'tipo' => 'devolucion',
            'items_devueltos' => [['variante_id' => $this->variante->id, 'cantidad' => 1]],
            'pagos' => [['metodo_pago_id' => $this->metodoPago->id, 'monto' => 30]],
        ];
        $token = $this->emitir($datos, 'devoluciones.reembolsar', $venta);

        $this->postJson('/api/v1/devoluciones', $datos, [self::CABECERA => $token])->assertCreated();
        $this->assertSame('0.00', $cuenta->refresh()->saldo_pendiente);
        $this->assertDatabaseHas('cuenta_cobrar_movimientos', [
            'cuenta_cobrar_id' => $cuenta->id, 'tipo' => 'devolucion', 'monto' => -70,
        ]);
    }

    public function test_el_impreso_de_venta_incluye_saldo_y_fecha_del_credito(): void
    {
        [$venta, $cuenta] = $this->ventaFinanciada();

        $this->getJson('/api/v1/ventas/'.$venta.'/impreso')->assertOk()
            ->assertJsonPath('data.credito.monto_credito', '70.00')
            ->assertJsonPath('data.credito.saldo_pendiente', '70.00')
            ->assertJsonPath('data.credito.fecha_vencimiento', $cuenta->fecha_vencimiento->toDateString());
    }
}
