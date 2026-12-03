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
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ClienteActivoOperacionTest extends TestCase
{
    use RefreshDatabase;

    private CajaSesion $caja;

    private MetodoPago $efectivo;

    private ProductoVariante $variante;

    private Cliente $cliente;

    protected function setUp(): void
    {
        parent::setUp();
        $usuario = Usuario::factory()->create();
        $rol = Rol::factory()->create(['tenant_id' => $usuario->tenant_id]);
        foreach (['ventas', 'apartados'] as $modulo) {
            $rol->permisos()->attach(Permiso::firstOrCreate(['nombre' => "{$modulo}.crear"], [
                'modulo' => $modulo, 'accion' => 'crear',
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
        $producto = Producto::factory()->create(['tenant_id' => $usuario->tenant_id, 'precio_venta' => 100, 'tasa_iva' => 0]);
        $this->variante = ProductoVariante::factory()->create(['producto_id' => $producto->id]);
        InventarioStock::factory()->create([
            'sucursal_id' => $usuario->sucursal_id, 'variante_id' => $this->variante->id, 'stock_actual' => 10,
        ]);
        $this->cliente = Cliente::factory()->create(['tenant_id' => $usuario->tenant_id]);
    }

    public function test_venta_rechaza_cliente_inactivo_y_admite_activo_y_publico_general(): void
    {
        $cuerpo = [
            'cliente_id' => $this->cliente->ulid,
            'items' => [['variante_id' => $this->variante->id, 'cantidad' => 1]],
            'pagos' => [['metodo_pago_id' => $this->efectivo->id, 'monto' => 100]],
        ];
        $this->cliente->update(['activo' => false]);
        $this->postJson('/api/v1/ventas', $cuerpo)->assertUnprocessable()
            ->assertJsonPath('error_code', 'cliente_inactivo');
        $this->assertDatabaseCount('ventas', 0);

        $this->cliente->update(['activo' => true]);
        $this->postJson('/api/v1/ventas', $cuerpo)->assertCreated();
        $cuerpo['cliente_id'] = $this->publicoGeneral()->ulid;
        $this->postJson('/api/v1/ventas', $cuerpo)->assertCreated();
    }

    public function test_apartado_rechaza_cliente_inactivo_y_admite_activo_y_publico_general(): void
    {
        $cuerpo = [
            'cliente_id' => $this->cliente->ulid,
            'items' => [['variante_id' => $this->variante->id, 'cantidad' => 1]],
            'fecha_vencimiento' => now()->addWeek()->toDateString(),
        ];
        $this->cliente->update(['activo' => false]);
        $this->postJson('/api/v1/apartados', $cuerpo)->assertUnprocessable()
            ->assertJsonPath('error_code', 'cliente_inactivo');
        $this->assertDatabaseCount('apartados', 0);

        $this->cliente->update(['activo' => true]);
        $this->postJson('/api/v1/apartados', $cuerpo)->assertCreated();
        $cuerpo['cliente_id'] = $this->publicoGeneral()->ulid;
        $this->postJson('/api/v1/apartados', $cuerpo)->assertCreated();
    }

    private function publicoGeneral(): Cliente
    {
        return Cliente::query()->where('tenant_id', $this->cliente->tenant_id)->where('es_sistema', true)->firstOrFail();
    }
}
