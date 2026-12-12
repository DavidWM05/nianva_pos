<?php

declare(strict_types=1);

namespace Tests\Feature\Reportes;

use App\Modules\Inventario\Models\InventarioStock;
use App\Modules\Inventario\Models\Producto;
use App\Modules\Inventario\Models\ProductoVariante;
use App\Modules\Metricas\Services\CrearContextoMetricas;
use App\Modules\Metricas\Services\ExistenciasMetricas;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Tenant;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Support\PreparaNegocio;
use Tests\TestCase;

final class ReordenTest extends TestCase
{
    use PreparaNegocio;
    use RefreshDatabase;

    public function test_total_coincide_con_kpi_stock_bajo_y_orden(): void
    {
        $this->prepararNegocio(['reportes.ver']);
        $this->producto->update(['tipo' => 'inventariable']);
        InventarioStock::query()->delete();
        foreach ([['1.000', '10.000'], ['2.000', '5.000'], ['20.000', '0.000']] as [$actual, $minimo]) {
            $v = ProductoVariante::factory()->create(['producto_id' => $this->producto->id]);
            InventarioStock::factory()->create(['sucursal_id' => $this->sucursal->id, 'variante_id' => $v->id, 'stock_actual' => $actual, 'stock_minimo' => $minimo, 'ultimo_costo' => '2.00']);
        }
        $contexto = app(CrearContextoMetricas::class)->paraReporte($this->sucursal->id);
        $this->actingAs($this->usuario);
        $this->getJson('/api/v1/inventario/reorden?rows=1&page=1')
            ->assertOk()->assertJsonPath('meta.total', 2)
            ->assertJsonPath('data.detalle.0.sugerido', '9.000');
        $this->getJson('/api/v1/inventario/reorden?rows=1&page=2')
            ->assertOk()->assertJsonPath('meta.total', 2)
            ->assertJsonPath('data.detalle.0.sugerido', '3.000');
        self::assertSame(2, app(ExistenciasMetricas::class)->alertasStockBajo($contexto));
    }

    public function test_sucursales_todas_y_tenant(): void
    {
        $this->prepararNegocio(['reportes.ver', 'sucursales.todas']);
        InventarioStock::query()->delete();
        $v = ProductoVariante::factory()->create(['producto_id' => $this->producto->id]);
        InventarioStock::factory()->create(['sucursal_id' => $this->sucursal->id, 'variante_id' => $v->id, 'stock_actual' => '1.000', 'stock_minimo' => '2.000']);
        $otra = Sucursal::create(['tenant_id' => $this->tenant->id, 'nombre' => 'Otra']);
        $v2 = ProductoVariante::factory()->create(['producto_id' => $this->producto->id]);
        InventarioStock::factory()->create(['sucursal_id' => $otra->id, 'variante_id' => $v2->id, 'stock_actual' => '1.000', 'stock_minimo' => '2.000']);
        $b = Tenant::create(['nombre' => 'B', 'pais' => 'MX', 'activo' => true]);
        $sb = Sucursal::create(['tenant_id' => $b->id, 'nombre' => 'B']);
        $pb = Producto::factory()->create(['tenant_id' => $b->id]);
        $vb = ProductoVariante::factory()->create(['producto_id' => $pb->id]);
        InventarioStock::factory()->create(['sucursal_id' => $sb->id, 'variante_id' => $vb->id, 'stock_actual' => '1.000', 'stock_minimo' => '2.000']);
        $this->actingAs($this->usuario);
        $this->getJson('/api/v1/inventario/reorden')->assertOk()->assertJsonPath('meta.total', 2);
        $this->getJson('/api/v1/inventario/reorden?sucursal_id='.$otra->id)->assertOk()->assertJsonPath('meta.total', 1)->assertJsonPath('data.detalle.0.sucursal_id', $otra->id);
    }

    public function test_exporta_csv(): void
    {
        $this->prepararNegocio(['reportes.ver', 'reportes.exportar']);
        $v = ProductoVariante::factory()->create(['producto_id' => $this->producto->id]);
        InventarioStock::factory()->create(['sucursal_id' => $this->sucursal->id, 'variante_id' => $v->id, 'stock_actual' => '1.000', 'stock_minimo' => '2.000']);
        $this->actingAs($this->usuario);
        $this->get('/api/v1/inventario/reorden/exportar')->assertOk()->assertHeader('content-type', 'text/csv; charset=UTF-8');
    }

    public function test_sucursal_y_tenant(): void
    {
        $this->prepararNegocio(['reportes.ver']);
        InventarioStock::query()->delete();
        $v = ProductoVariante::factory()->create(['producto_id' => $this->producto->id]);
        InventarioStock::factory()->create(['sucursal_id' => $this->sucursal->id, 'variante_id' => $v->id, 'stock_actual' => '1.000', 'stock_minimo' => '2.000']);
        $ajena = Sucursal::create(['tenant_id' => $this->tenant->id, 'nombre' => 'Ajena']);
        $this->actingAs($this->usuario);
        $this->getJson('/api/v1/inventario/reorden?sucursal_id='.$ajena->id)->assertOk()->assertJsonPath('meta.total', 1);
    }
}
