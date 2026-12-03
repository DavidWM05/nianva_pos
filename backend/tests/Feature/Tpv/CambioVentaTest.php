<?php

namespace Tests\Feature\Tpv;

use App\Modules\Crm\Models\Cliente;
use App\Modules\Inventario\Models\InventarioStock;
use App\Modules\Inventario\Models\Producto;
use App\Modules\Inventario\Models\ProductoVariante;
use App\Modules\Nucleo\Models\MetodoPago;
use App\Modules\Nucleo\Models\Permiso;
use App\Modules\Nucleo\Models\Rol;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Tpv\Models\CajaSesion;
use App\Modules\Tpv\Services\CajaService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CambioVentaTest extends TestCase
{
    use RefreshDatabase;

    private CajaSesion $caja;

    private MetodoPago $efectivo;

    private MetodoPago $tarjeta;

    private ProductoVariante $variante;

    private Cliente $cliente;

    protected function setUp(): void
    {
        parent::setUp();
        $usuario = Usuario::factory()->create();
        $rol = Rol::factory()->create(['tenant_id' => $usuario->tenant_id]);
        foreach (['ver', 'crear'] as $accion) {
            $rol->permisos()->attach(Permiso::firstOrCreate(['nombre' => "ventas.{$accion}"], [
                'modulo' => 'ventas', 'accion' => $accion,
            ]));
        }
        $usuario->roles()->attach($rol);
        $this->actingAs($usuario->refresh());
        $this->caja = CajaSesion::factory()->create([
            'sucursal_id' => $usuario->sucursal_id,
            'usuario_id' => $usuario->id,
        ]);
        $this->seleccionarTerminalParaPrueba((int) $this->caja->terminal_id);
        $this->efectivo = MetodoPago::factory()->create(['tenant_id' => $usuario->tenant_id, 'tipo' => 'efectivo']);
        $this->tarjeta = MetodoPago::factory()->create(['tenant_id' => $usuario->tenant_id, 'tipo' => 'tarjeta']);
        $producto = Producto::factory()->create(['tenant_id' => $usuario->tenant_id, 'precio_venta' => 100, 'tasa_iva' => 0]);
        $this->variante = ProductoVariante::factory()->create(['producto_id' => $producto->id]);
        InventarioStock::factory()->create([
            'sucursal_id' => $usuario->sucursal_id, 'variante_id' => $this->variante->id, 'stock_actual' => 10,
        ]);
        $this->cliente = Cliente::factory()->create(['tenant_id' => $usuario->tenant_id]);
    }

    private function cuerpo(array $efectivo = [], bool $mixto = false): array
    {
        $pagos = [['metodo_pago_id' => $this->efectivo->id, 'monto' => $mixto ? 40 : 100, ...$efectivo]];
        if ($mixto) {
            $pagos[] = ['metodo_pago_id' => $this->tarjeta->id, 'monto' => 60, 'efectivo_recibido' => 80];
        }

        return [
            'cliente_id' => $this->cliente->ulid,
            'items' => [['variante_id' => $this->variante->id, 'cantidad' => 1]],
            'pagos' => $pagos,
        ];
    }

    public function test_registra_cambio_y_devuelve_el_mismo_al_reintentar_y_consultar(): void
    {
        $cuerpo = $this->cuerpo(['efectivo_recibido' => '150.25']);
        $cabeceras = ['Idempotency-Key' => '01J00000000000000000000001'];
        $primera = $this->postJson('/api/v1/ventas', $cuerpo, $cabeceras)->assertCreated()
            ->assertJsonPath('data.metodos_pago.0.efectivo_recibido', '150.25')
            ->assertJsonPath('data.metodos_pago.0.cambio', '50.25');
        $this->postJson('/api/v1/ventas', $cuerpo, $cabeceras)->assertCreated()->assertExactJson($primera->json());
        $venta = $primera->json('data.id');
        $this->getJson("/api/v1/ventas/{$venta}")->assertOk()->assertJsonPath('data.metodos_pago.0.cambio', '50.25');
        $this->getJson("/api/v1/ventas/{$venta}/impreso")->assertOk();
        $this->assertDatabaseCount('ventas', 1);
    }

    public function test_rechaza_efectivo_insuficiente_sin_registrar_venta(): void
    {
        $this->postJson('/api/v1/ventas', $this->cuerpo(['efectivo_recibido' => '99.99']))
            ->assertUnprocessable()->assertJsonPath('error_code', 'efectivo_insuficiente');
        $this->assertDatabaseCount('ventas', 0);
    }

    public function test_pago_legado_usa_el_monto_como_recibido(): void
    {
        $this->postJson('/api/v1/ventas', $this->cuerpo())->assertCreated()
            ->assertJsonPath('data.metodos_pago.0.efectivo_recibido', '100.00')
            ->assertJsonPath('data.metodos_pago.0.cambio', '0.00');
    }

    public function test_pago_mixto_y_corte_suman_solo_el_monto_aplicado(): void
    {
        $this->postJson('/api/v1/ventas', $this->cuerpo(['efectivo_recibido' => 50], true))->assertCreated()
            ->assertJsonPath('data.metodos_pago.0.cambio', '10.00')
            ->assertJsonPath('data.metodos_pago.1.efectivo_recibido', null)
            ->assertJsonPath('data.metodos_pago.1.cambio', null);
        $cierre = app(CajaService::class)->cerrarCajaConSesion($this->caja, [
            ['metodo_pago_id' => $this->efectivo->id, 'monto' => 40],
            ['metodo_pago_id' => $this->tarjeta->id, 'monto' => 60],
        ]);
        $this->assertEquals(100, $cierre->total_ventas_sistema);
        $this->assertDatabaseHas('caja_movimientos', [
            'caja_sesion_id' => $this->caja->id, 'tipo' => 'venta', 'metodo_pago_id' => $this->efectivo->id, 'monto' => 40,
        ]);
    }
}
