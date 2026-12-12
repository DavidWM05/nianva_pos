<?php

declare(strict_types=1);

namespace Tests\Feature\Reportes;

use App\Modules\Inventario\Models\InventarioStock;
use App\Modules\Inventario\Models\Producto;
use App\Modules\Inventario\Models\ProductoVariante;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Tenant;
use App\Modules\Nucleo\Support\DecimalApi;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\Support\PreparaNegocio;
use Tests\TestCase;

final class StockMinimoMasivoTest extends TestCase
{
    use PreparaNegocio;
    use RefreshDatabase;

    public function test_actualiza_por_ids_y_conserva_stock_actual(): void
    {
        $this->prepararNegocio(['inventario.editar']);
        InventarioStock::query()->delete();
        $variante = ProductoVariante::factory()->create(['producto_id' => $this->producto->id]);
        $stock = InventarioStock::factory()->create(['sucursal_id' => $this->sucursal->id, 'variante_id' => $variante->id, 'stock_actual' => '7.000', 'stock_minimo' => '0.000']);
        $this->actingAs($this->usuario);
        $this->withHeader('Idempotency-Key', (string) Str::ulid())->putJson('/api/v1/inventario/stock-minimo', ['sucursal_id' => $this->sucursal->id, 'stock_minimo' => '9.500', 'variante_ids' => [$variante->id]])
            ->assertOk()->assertJsonPath('actualizadas', 1);
        self::assertSame('9.500', DecimalApi::cantidad(InventarioStock::findOrFail($stock->id)->getAttribute('stock_minimo')));
        self::assertSame('7.000', DecimalApi::cantidad(InventarioStock::findOrFail($stock->id)->getAttribute('stock_actual')));
    }

    public function test_por_filtro_conserva_stock_actual(): void
    {
        $this->prepararNegocio(['inventario.editar']);
        InventarioStock::query()->delete();
        $v = ProductoVariante::factory()->create(['producto_id' => $this->producto->id]);
        $stock = InventarioStock::factory()->create(['sucursal_id' => $this->sucursal->id, 'variante_id' => $v->id, 'stock_actual' => '4.000', 'stock_minimo' => '0.000']);
        $this->actingAs($this->usuario);
        $this->withHeader('Idempotency-Key', (string) Str::ulid())->putJson('/api/v1/inventario/stock-minimo', ['sucursal_id' => $this->sucursal->id, 'stock_minimo' => '6', 'filtro' => ['q' => 'Playera']])->assertOk()->assertJsonPath('actualizadas', 1);
        self::assertSame('6.000', DecimalApi::cantidad(InventarioStock::findOrFail($stock->id)->getAttribute('stock_minimo')));
        self::assertSame('4.000', DecimalApi::cantidad(InventarioStock::findOrFail($stock->id)->getAttribute('stock_actual')));
    }

    public function test_sucursal_ajena_sin_todas_es_rechazada(): void
    {
        $this->prepararNegocio(['inventario.editar']);
        $ajena = Sucursal::create(['tenant_id' => $this->tenant->id, 'nombre' => 'Ajena']);
        $this->actingAs($this->usuario);
        $this->withHeader('Idempotency-Key', (string) Str::ulid())->putJson('/api/v1/inventario/stock-minimo', ['sucursal_id' => $ajena->id, 'stock_minimo' => '2', 'variante_ids' => [$this->variante->id]])->assertStatus(422);
    }

    public function test_no_toca_variante_de_otro_tenant(): void
    {
        $this->prepararNegocio(['inventario.editar']);
        $b = Tenant::create(['nombre' => 'B', 'pais' => 'MX', 'activo' => true]);
        $sb = Sucursal::create(['tenant_id' => $b->id, 'nombre' => 'B']);
        $pb = Producto::factory()->create(['tenant_id' => $b->id]);
        $vb = ProductoVariante::factory()->create(['producto_id' => $pb->id]);
        $stockB = InventarioStock::factory()->create(['sucursal_id' => $sb->id, 'variante_id' => $vb->id, 'stock_actual' => '1.000', 'stock_minimo' => '0.000']);
        $this->actingAs($this->usuario);
        $this->withHeader('Idempotency-Key', (string) Str::ulid())->putJson('/api/v1/inventario/stock-minimo', ['sucursal_id' => $this->sucursal->id, 'stock_minimo' => '3', 'variante_ids' => [$vb->id]])->assertOk()->assertJsonPath('actualizadas', 0);
        self::assertSame('0.000', DecimalApi::cantidad(InventarioStock::sinTenant()->findOrFail($stockB->id)->getAttribute('stock_minimo')));
    }

    public function test_filtro_sin_criterios_responde_422_y_no_cambia_minimos(): void
    {
        $this->prepararNegocio(['inventario.editar']);
        InventarioStock::query()->delete();
        $variante = ProductoVariante::factory()->create(['producto_id' => $this->producto->id]);
        $stock = InventarioStock::factory()->create(['sucursal_id' => $this->sucursal->id, 'variante_id' => $variante->id, 'stock_actual' => '1.000', 'stock_minimo' => '0.000']);
        $this->actingAs($this->usuario);
        $this->withHeader('Idempotency-Key', (string) Str::ulid())->putJson('/api/v1/inventario/stock-minimo', ['sucursal_id' => $this->sucursal->id, 'stock_minimo' => '5', 'filtro' => []])
            ->assertStatus(422);
        self::assertSame('0.000', DecimalApi::cantidad(InventarioStock::findOrFail($stock->id)->getAttribute('stock_minimo')));
    }

    public function test_rechaza_mas_de_500_ids(): void
    {
        $this->prepararNegocio(['inventario.editar']);
        $this->actingAs($this->usuario);
        $this->withHeader('Idempotency-Key', (string) Str::ulid())->putJson('/api/v1/inventario/stock-minimo', ['sucursal_id' => $this->sucursal->id, 'stock_minimo' => '1', 'variante_ids' => range(1, 501)])
            ->assertStatus(422);
    }

    public function test_omite_servicios(): void
    {
        $this->prepararNegocio(['inventario.editar']);
        $servicio = Producto::factory()->create(['tenant_id' => $this->tenant->id, 'tipo' => 'servicio']);
        $variante = ProductoVariante::factory()->create(['producto_id' => $servicio->id]);
        InventarioStock::factory()->create(['sucursal_id' => $this->sucursal->id, 'variante_id' => $variante->id, 'stock_actual' => '0.000', 'stock_minimo' => '0.000']);
        $this->actingAs($this->usuario);
        $this->withHeader('Idempotency-Key', (string) Str::ulid())->putJson('/api/v1/inventario/stock-minimo', ['sucursal_id' => $this->sucursal->id, 'stock_minimo' => '2', 'variante_ids' => [$variante->id]])
            ->assertOk()->assertJsonPath('actualizadas', 0)->assertJsonPath('omitidas', 1);
    }
}
