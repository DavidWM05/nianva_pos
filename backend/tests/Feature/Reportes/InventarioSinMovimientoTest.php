<?php

declare(strict_types=1);

namespace Tests\Feature\Reportes;

use App\Modules\Inventario\Models\InventarioStock;
use App\Modules\Inventario\Models\Kardex;
use App\Modules\Inventario\Models\Producto;
use App\Modules\Inventario\Models\ProductoVariante;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Tenant;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Support\PreparaNegocio;
use Tests\TestCase;

final class InventarioSinMovimientoTest extends TestCase
{
    use PreparaNegocio;
    use RefreshDatabase;

    public function test_requiere_permiso_y_valida_dias(): void
    {
        $this->prepararNegocio([]);
        $this->actingAs($this->usuario)->getJson('/api/v1/inventario/sin-movimiento')->assertForbidden();

        $this->prepararNegocio(['reportes.ver']);
        $this->actingAs($this->usuario);
        $this->getJson('/api/v1/inventario/sin-movimiento?dias=0')->assertStatus(422);
        $this->getJson('/api/v1/inventario/sin-movimiento?dias=366')->assertStatus(422);
    }

    public function test_exporta_csv(): void
    {
        $this->prepararNegocio(['reportes.ver', 'reportes.exportar']);
        $variante = ProductoVariante::factory()->create(['producto_id' => $this->producto->id]);
        InventarioStock::factory()->create(['sucursal_id' => $this->sucursal->id, 'variante_id' => $variante->id, 'stock_actual' => '5.000', 'costo_promedio' => '1.00']);
        $this->actingAs($this->usuario);

        $this->get('/api/v1/inventario/sin-movimiento/exportar')->assertOk()->assertHeader('content-type', 'text/csv; charset=UTF-8');
    }

    public function test_excluye_servicios(): void
    {
        $this->prepararNegocio(['reportes.ver']);
        InventarioStock::query()->delete();
        Kardex::query()->delete();
        $servicio = Producto::factory()->create(['tenant_id' => $this->tenant->id, 'tipo' => 'servicio']);
        $variante = ProductoVariante::factory()->create(['producto_id' => $servicio->id]);
        InventarioStock::factory()->create(['sucursal_id' => $this->sucursal->id, 'variante_id' => $variante->id, 'stock_actual' => '5.000', 'costo_promedio' => '1.00']);
        $this->actingAs($this->usuario);

        $this->getJson('/api/v1/inventario/sin-movimiento')->assertOk()->assertJsonPath('data.totales.variantes', 0);
    }

    public function test_sucursal_se_respeta_con_y_sin_todas(): void
    {
        $this->prepararNegocio(['reportes.ver']);
        InventarioStock::query()->delete();
        Kardex::query()->delete();
        $variante = ProductoVariante::factory()->create(['producto_id' => $this->producto->id]);
        InventarioStock::factory()->create(['sucursal_id' => $this->sucursal->id, 'variante_id' => $variante->id, 'stock_actual' => '1.000', 'costo_promedio' => '1.00']);
        $ajena = Sucursal::create(['tenant_id' => $this->tenant->id, 'nombre' => 'Ajena']);
        $this->actingAs($this->usuario);
        $this->getJson('/api/v1/inventario/sin-movimiento?sucursal_id='.$ajena->id)->assertOk()->assertJsonPath('data.totales.variantes', 1)->assertJsonPath('data.detalle.0.sucursal_id', $this->sucursal->id);
    }

    public function test_aisla_tenant(): void
    {
        $this->prepararNegocio(['reportes.ver']);
        InventarioStock::query()->delete();
        Kardex::query()->delete();
        $variante = ProductoVariante::factory()->create(['producto_id' => $this->producto->id]);
        InventarioStock::factory()->create(['sucursal_id' => $this->sucursal->id, 'variante_id' => $variante->id, 'stock_actual' => '1.000', 'costo_promedio' => '1.00']);
        $otro = Tenant::create(['nombre' => 'Otro', 'pais' => 'MX', 'activo' => true]);
        $sucursalB = Sucursal::create(['tenant_id' => $otro->id, 'nombre' => 'B']);
        $productoB = Producto::factory()->create(['tenant_id' => $otro->id]);
        $varianteB = ProductoVariante::factory()->create(['producto_id' => $productoB->id]);
        InventarioStock::factory()->create(['sucursal_id' => $sucursalB->id, 'variante_id' => $varianteB->id, 'stock_actual' => '5.000', 'costo_promedio' => '1.00']);
        $this->actingAs($this->usuario);
        $this->getJson('/api/v1/inventario/sin-movimiento')->assertOk()->assertJsonPath('data.totales.variantes', 1);
    }

    public function test_nunca_primero_y_luego_el_mas_antiguo(): void
    {
        $this->prepararNegocio(['reportes.ver']);
        InventarioStock::query()->delete();
        Kardex::query()->delete();
        foreach ([150, 120] as $dias) {
            $variante = ProductoVariante::factory()->create(['producto_id' => $this->producto->id]);
            InventarioStock::factory()->create(['sucursal_id' => $this->sucursal->id, 'variante_id' => $variante->id, 'stock_actual' => '1.000', 'costo_promedio' => '1.00']);
            Kardex::factory()->create(['sucursal_id' => $this->sucursal->id, 'variante_id' => $variante->id, 'fecha' => now()->subDays($dias)]);
        }
        $nunca = ProductoVariante::factory()->create(['producto_id' => $this->producto->id]);
        InventarioStock::factory()->create(['sucursal_id' => $this->sucursal->id, 'variante_id' => $nunca->id, 'stock_actual' => '1.000', 'costo_promedio' => '1.00']);
        $this->actingAs($this->usuario);
        $this->getJson('/api/v1/inventario/sin-movimiento')
            ->assertOk()
            ->assertJsonPath('data.detalle.0.dias_sin_movimiento', null)
            ->assertJsonPath('data.detalle.1.dias_sin_movimiento', 150)
            ->assertJsonPath('data.detalle.2.dias_sin_movimiento', 120);
    }

    public function test_incluye_nunca_y_antiguos_y_excluye_recientes(): void
    {
        $this->prepararNegocio(['reportes.ver']);
        InventarioStock::query()->delete();
        Kardex::query()->delete();
        $nunca = ProductoVariante::factory()->create(['producto_id' => $this->producto->id]);
        $viejo = ProductoVariante::factory()->create(['producto_id' => $this->producto->id]);
        $reciente = ProductoVariante::factory()->create(['producto_id' => $this->producto->id]);
        foreach ([$nunca, $viejo, $reciente] as $variante) {
            InventarioStock::factory()->create(['sucursal_id' => $this->sucursal->id, 'variante_id' => $variante->id, 'stock_actual' => '5.000', 'costo_promedio' => '1.00']);
        }
        Kardex::factory()->create(['sucursal_id' => $this->sucursal->id, 'variante_id' => $viejo->id, 'fecha' => now()->subDays(120)]);
        Kardex::factory()->create(['sucursal_id' => $this->sucursal->id, 'variante_id' => $reciente->id, 'fecha' => now()->subDays(2)]);
        $this->actingAs($this->usuario);

        $this->getJson('/api/v1/inventario/sin-movimiento?dias=90')
            ->assertOk()
            ->assertJsonPath('data.totales.variantes', 2)
            ->assertJsonPath('data.detalle.0.dias_sin_movimiento', null)
            ->assertJsonPath('data.detalle.1.dias_sin_movimiento', 120);
    }
}
