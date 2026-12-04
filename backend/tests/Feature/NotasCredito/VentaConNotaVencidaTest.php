<?php

namespace Tests\Feature\NotasCredito;

use App\Modules\Crm\Models\Cliente;
use App\Modules\Devoluciones\Models\Devolucion;
use App\Modules\Inventario\Models\InventarioStock;
use App\Modules\Inventario\Models\Producto;
use App\Modules\Inventario\Models\ProductoVariante;
use App\Modules\NotasCredito\Models\NotaCredito;
use App\Modules\Nucleo\Models\MetodoPago;
use App\Modules\Nucleo\Models\Permiso;
use App\Modules\Nucleo\Models\Rol;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Tpv\Models\CajaSesion;
use App\Modules\Tpv\Models\Venta;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class VentaConNotaVencidaTest extends TestCase
{
    use RefreshDatabase;

    public function test_venta_con_nota_activa_vencida_se_rechaza_sin_efectos(): void
    {
        $this->travelTo(now()->setDate(2026, 12, 3)->setTime(14, 30));
        $usuario = Usuario::factory()->create();
        $rol = Rol::factory()->create(['tenant_id' => $usuario->tenant_id]);
        $rol->permisos()->attach(Permiso::firstOrCreate(['nombre' => 'ventas.crear'], [
            'modulo' => 'ventas',
            'accion' => 'crear',
        ]));
        $usuario->roles()->attach($rol);
        $this->actingAs($usuario->refresh());

        $caja = CajaSesion::factory()->create([
            'sucursal_id' => $usuario->sucursal_id,
            'usuario_id' => $usuario->id,
        ]);
        $this->seleccionarTerminalParaPrueba((int) $caja->terminal_id);
        $cliente = Cliente::factory()->create(['tenant_id' => $usuario->tenant_id]);
        $efectivo = MetodoPago::factory()->create(['tenant_id' => $usuario->tenant_id, 'tipo' => 'efectivo']);
        MetodoPago::factory()->create(['tenant_id' => $usuario->tenant_id, 'nombre' => 'Nota de Crédito', 'tipo' => 'digital']);

        $producto = Producto::factory()->create(['tenant_id' => $usuario->tenant_id, 'precio_venta' => 100, 'tasa_iva' => 0]);
        $variante = ProductoVariante::factory()->create(['producto_id' => $producto->id]);
        $stock = InventarioStock::factory()->create([
            'sucursal_id' => $usuario->sucursal_id,
            'variante_id' => $variante->id,
            'stock_actual' => 10,
        ]);
        $ventaOriginal = Venta::factory()->create([
            'tenant_id' => $usuario->tenant_id,
            'sucursal_id' => $usuario->sucursal_id,
            'usuario_id' => $usuario->id,
            'caja_sesion_id' => $caja->id,
            'cliente_id' => $cliente->id,
        ]);
        $devolucion = Devolucion::factory()->create(['venta_id' => $ventaOriginal->id]);
        $nota = NotaCredito::factory()->vencidaSinMarcar()->create([
            'devolucion_id' => $devolucion->id,
            'tenant_id' => $usuario->tenant_id,
            'cliente_id' => $cliente->id,
            'monto_original' => 60,
            'saldo_disponible' => 60,
        ]);
        $ventasPrevias = DB::table('ventas')->count();

        $this->postJson('/api/v1/ventas', [
            'cliente_id' => $cliente->ulid,
            'nota_credito_id' => $nota->ulid,
            'items' => [['variante_id' => $variante->id, 'cantidad' => 1]],
            'pagos' => [['metodo_pago_id' => $efectivo->id, 'monto' => 40]],
        ])->assertUnprocessable()->assertJsonPath('error_code', 'nota_credito_expirada');

        $this->assertDatabaseCount('ventas', $ventasPrevias);
        $this->assertDatabaseHas('inventario_stock', ['id' => $stock->id, 'stock_actual' => 10]);
        $this->assertDatabaseHas('notas_credito', ['id' => $nota->id, 'saldo_disponible' => 60, 'estado' => 'activa']);
        $this->assertDatabaseMissing('nota_credito_usos', ['nota_credito_id' => $nota->id]);
    }
}
