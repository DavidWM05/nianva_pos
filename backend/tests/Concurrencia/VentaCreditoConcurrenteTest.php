<?php

declare(strict_types=1);

namespace Tests\Concurrencia;

use App\Modules\Crm\Models\Cliente;
use App\Modules\CuentasCobrar\Models\CuentaCobrar;
use App\Modules\Inventario\Models\InventarioStock;
use App\Modules\Inventario\Models\Producto;
use App\Modules\Inventario\Models\ProductoVariante;
use App\Modules\Nucleo\Database\Seeders\NucleoRolesPermisosSeeder;
use App\Modules\Nucleo\Models\MetodoPago;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Tenant;
use App\Modules\Nucleo\Models\Terminal;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Services\TenantContext;
use App\Modules\Tpv\Models\CajaSesion;
use App\Modules\Tpv\Models\Venta;
use Illuminate\Support\Facades\DB;
use PHPUnit\Framework\Attributes\Group;
use Tests\TestCase;

#[Group('concurrencia')]
final class VentaCreditoConcurrenteTest extends TestCase
{
    public function test_dos_ventas_con_credito_del_mismo_cliente_no_exceden_el_limite(): void
    {
        $this->assertSame('mysql', DB::connection()->getDriverName());
        $this->seed(NucleoRolesPermisosSeeder::class);
        $tenant = Tenant::factory()->create();
        app(TenantContext::class)->set($tenant);
        $hijos = [];
        $bloqueador = null;

        try {
            $sucursal = Sucursal::factory()->create(['tenant_id' => $tenant->id]);
            $cliente = Cliente::factory()->create(['tenant_id' => $tenant->id, 'limite_credito' => 100]);
            $metodo = MetodoPago::factory()->create(['tenant_id' => $tenant->id]);
            $producto = Producto::factory()->create(['tenant_id' => $tenant->id, 'precio_venta' => 100, 'tasa_iva' => 0]);
            $variante = ProductoVariante::factory()->create(['producto_id' => $producto->id]);
            InventarioStock::factory()->create(['sucursal_id' => $sucursal->id, 'variante_id' => $variante->id, 'stock_actual' => 2]);
            $terminales = Terminal::factory()->count(2)->create(['tenant_id' => $tenant->id, 'sucursal_id' => $sucursal->id]);
            $usuarios = Usuario::factory()->admin()->count(2)->create(['tenant_id' => $tenant->id, 'sucursal_id' => $sucursal->id]);
            foreach ($terminales as $i => $terminal) {
                CajaSesion::factory()->create(['sucursal_id' => $sucursal->id, 'terminal_id' => $terminal->id, 'usuario_id' => $usuarios[$i]->id]);
            }

            config(['database.connections.bloqueador' => config('database.connections.'.DB::getDefaultConnection())]);
            $bloqueador = DB::connection('bloqueador');
            $bloqueador->beginTransaction();
            $bloqueador->table('clientes')->where('id', $cliente->id)->lockForUpdate()->first();

            foreach ($terminales as $i => $terminal) {
                $hijos[] = ProcesosConcurrentes::iniciar('venta', [
                    'tenant' => $tenant->id, 'usuario' => $usuarios[$i]->id,
                    'cliente' => $cliente->id, 'metodo' => $metodo->id, 'variante' => $variante->id,
                    'terminal' => $terminal->id, 'credito' => 100,
                ]);
            }
            foreach ($hijos as $hijo) {
                ProcesosConcurrentes::esperarBloqueo($hijo);
            }
            $bloqueador->commit();

            $resultados = [];
            foreach ($hijos as $hijo) {
                $hijo->wait();
                $this->assertSame(0, $hijo->getExitCode(), $hijo->getErrorOutput());
                $eventos = ProcesosConcurrentes::eventos($hijo);
                $resultados[] = $eventos[array_key_last($eventos)]['resultado'];
            }
            sort($resultados);
            $this->assertSame(['supervisor_requerido', 'venta'], $resultados);
            $this->assertSame(1, Venta::query()->where('tenant_id', $tenant->id)->count());
            $this->assertSame('100.00', CuentaCobrar::query()->where('cliente_id', $cliente->id)->sole()->saldo_pendiente);
        } finally {
            foreach ($hijos as $hijo) {
                ProcesosConcurrentes::cerrar($hijo);
            }
            if ($bloqueador !== null && $bloqueador->transactionLevel() > 0) {
                $bloqueador->rollBack();
            }
            DB::purge('bloqueador');
            app(TenantContext::class)->set(null);
        }
    }
}
