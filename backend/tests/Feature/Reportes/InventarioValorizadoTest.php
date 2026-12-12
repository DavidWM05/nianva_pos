<?php

declare(strict_types=1);

namespace Tests\Feature\Reportes;

use App\Modules\Inventario\Models\Categoria;
use App\Modules\Inventario\Models\InventarioStock;
use App\Modules\Inventario\Models\Kardex;
use App\Modules\Inventario\Models\Producto;
use App\Modules\Inventario\Models\ProductoVariante;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Tenant;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Support\PreparaNegocio;
use Tests\TestCase;

final class InventarioValorizadoTest extends TestCase
{
    use PreparaNegocio;
    use RefreshDatabase;

    public function test_valoriza_existencias_y_totales_del_filtro_completo(): void
    {
        $this->prepararNegocio(['reportes.ver']);
        InventarioStock::query()->delete();
        Kardex::query()->delete();
        $primera = ProductoVariante::factory()->create(['producto_id' => $this->producto->id]);
        InventarioStock::factory()->create(['sucursal_id' => $this->sucursal->id, 'variante_id' => $primera->id, 'stock_actual' => '10.000', 'costo_promedio' => '2.50']);
        $segunda = ProductoVariante::factory()->create(['producto_id' => $this->producto->id]);
        InventarioStock::factory()->create(['sucursal_id' => $this->sucursal->id, 'variante_id' => $segunda->id, 'stock_actual' => '3.000', 'costo_promedio' => '4.00']);
        $tercera = ProductoVariante::factory()->create(['producto_id' => $this->producto->id]);
        InventarioStock::factory()->create(['sucursal_id' => $this->sucursal->id, 'variante_id' => $tercera->id, 'stock_actual' => '-1.000', 'costo_promedio' => '5.00']);
        $this->actingAs($this->usuario);

        $this->getJson('/api/v1/inventario/valorizado?rows=100')
            ->assertOk()
            ->assertJsonPath('data.totales.variantes', 3)
            ->assertJsonPath('data.totales.valor', '32.00')
            ->assertJsonPath('data.totales.existencias.0.unidad', 'Pieza')
            ->assertJsonPath('data.totales.existencias.0.existencia', '12.000')
            ->assertJsonPath('data.detalle.0.valor', '25.00');

        $this->getJson('/api/v1/inventario/valorizado?rows=2')
            ->assertOk()
            ->assertJsonPath('meta.total', 3)
            ->assertJsonCount(2, 'data.detalle');
    }

    public function test_sin_permiso_responde_403(): void
    {
        $this->prepararNegocio([]);
        $this->actingAs($this->usuario);

        $this->getJson('/api/v1/inventario/valorizado')->assertForbidden();
    }

    public function test_exporta_csv_con_permiso_de_exportar(): void
    {
        $this->prepararNegocio(['reportes.ver', 'reportes.exportar']);
        $variante = ProductoVariante::factory()->create(['producto_id' => $this->producto->id]);
        InventarioStock::factory()->create(['sucursal_id' => $this->sucursal->id, 'variante_id' => $variante->id, 'stock_actual' => '2.000', 'costo_promedio' => '3.00']);
        $this->actingAs($this->usuario);

        $this->get('/api/v1/inventario/valorizado/exportar')
            ->assertOk()
            ->assertHeader('content-type', 'text/csv; charset=UTF-8');
    }

    public function test_filtra_por_categoria_y_texto(): void
    {
        $this->prepararNegocio(['reportes.ver']);
        InventarioStock::query()->delete();
        $otraCategoria = Categoria::factory()->create(['tenant_id' => $this->tenant->id, 'nombre' => 'Bebidas']);
        $producto = Producto::factory()->create(['tenant_id' => $this->tenant->id, 'categoria_id' => $otraCategoria->id, 'nombre' => 'Cafe molido']);
        $variante = ProductoVariante::factory()->create(['producto_id' => $producto->id, 'codigo_barras' => 'CAFE-1']);
        InventarioStock::factory()->create(['sucursal_id' => $this->sucursal->id, 'variante_id' => $variante->id, 'stock_actual' => '2.000', 'costo_promedio' => '3.00']);
        $this->actingAs($this->usuario);

        $this->getJson('/api/v1/inventario/valorizado?filtro_categoria='.$otraCategoria->id.'&q=Cafe')
            ->assertOk()->assertJsonPath('data.totales.variantes', 1);
    }

    public function test_excluye_productos_servicio(): void
    {
        $this->prepararNegocio(['reportes.ver']);
        InventarioStock::query()->delete();
        $servicio = Producto::factory()->create(['tenant_id' => $this->tenant->id, 'tipo' => 'servicio']);
        $variante = ProductoVariante::factory()->create(['producto_id' => $servicio->id]);
        InventarioStock::factory()->create(['sucursal_id' => $this->sucursal->id, 'variante_id' => $variante->id, 'stock_actual' => '5.000', 'costo_promedio' => '1.00']);
        $this->actingAs($this->usuario);

        $this->getJson('/api/v1/inventario/valorizado')->assertOk()->assertJsonPath('data.totales.variantes', 0);
    }

    public function test_sucursal_ajena_se_ignora_sin_sucursales_todas(): void
    {
        $this->prepararNegocio(['reportes.ver']);
        InventarioStock::query()->delete();
        $propia = ProductoVariante::factory()->create(['producto_id' => $this->producto->id]);
        InventarioStock::factory()->create(['sucursal_id' => $this->sucursal->id, 'variante_id' => $propia->id, 'stock_actual' => '2.000', 'costo_promedio' => '3.00']);
        $ajena = Sucursal::create(['tenant_id' => $this->tenant->id, 'nombre' => 'Ajena']);
        $varianteAjena = ProductoVariante::factory()->create(['producto_id' => $this->producto->id]);
        InventarioStock::factory()->create(['sucursal_id' => $ajena->id, 'variante_id' => $varianteAjena->id, 'stock_actual' => '9.000', 'costo_promedio' => '1.00']);
        $this->actingAs($this->usuario);

        $this->getJson('/api/v1/inventario/valorizado?sucursal_id='.$ajena->id)
            ->assertOk()->assertJsonPath('data.totales.variantes', 1)
            ->assertJsonPath('data.detalle.0.sucursal_id', $this->sucursal->id);
    }

    public function test_sucursales_todas_filtra_y_sin_filtro_ve_todas(): void
    {
        $this->prepararNegocio(['reportes.ver', 'sucursales.todas']);
        InventarioStock::query()->delete();
        $variante = ProductoVariante::factory()->create(['producto_id' => $this->producto->id]);
        InventarioStock::factory()->create(['sucursal_id' => $this->sucursal->id, 'variante_id' => $variante->id, 'stock_actual' => '1.000', 'costo_promedio' => '1.00']);
        $otra = Sucursal::create(['tenant_id' => $this->tenant->id, 'nombre' => 'Otra']);
        $varianteOtra = ProductoVariante::factory()->create(['producto_id' => $this->producto->id]);
        InventarioStock::factory()->create(['sucursal_id' => $otra->id, 'variante_id' => $varianteOtra->id, 'stock_actual' => '2.000', 'costo_promedio' => '2.00']);
        $this->actingAs($this->usuario);

        $this->getJson('/api/v1/inventario/valorizado')->assertOk()->assertJsonPath('data.totales.variantes', 2);
        $this->getJson('/api/v1/inventario/valorizado?sucursal_id='.$otra->id)
            ->assertOk()->assertJsonPath('data.totales.variantes', 1)
            ->assertJsonPath('data.detalle.0.sucursal_id', $otra->id);
    }

    public function test_pagina_dos_es_la_segunda_fila_y_totales_del_filtro(): void
    {
        $this->prepararNegocio(['reportes.ver']);
        InventarioStock::query()->delete();
        foreach (['9.000', '3.000', '1.000'] as $existencia) {
            $variante = ProductoVariante::factory()->create(['producto_id' => $this->producto->id]);
            InventarioStock::factory()->create(['sucursal_id' => $this->sucursal->id, 'variante_id' => $variante->id, 'stock_actual' => $existencia, 'costo_promedio' => '2.00']);
        }
        $this->actingAs($this->usuario);

        $this->getJson('/api/v1/inventario/valorizado?rows=1&page=2')
            ->assertOk()->assertJsonPath('meta.total', 3)
            ->assertJsonPath('data.detalle.0.existencia', '3.000')
            ->assertJsonPath('data.totales.variantes', 3)
            ->assertJsonPath('data.totales.valor', '26.00');
    }

    public function test_solo_con_valor_excluye_costo_cero(): void
    {
        $this->prepararNegocio(['reportes.ver']);
        InventarioStock::query()->delete();
        Kardex::query()->delete();
        $variante = ProductoVariante::factory()->create(['producto_id' => $this->producto->id]);
        InventarioStock::factory()->create(['sucursal_id' => $this->sucursal->id, 'variante_id' => $variante->id, 'stock_actual' => '10.000', 'costo_promedio' => '0.00']);
        $this->actingAs($this->usuario);

        $this->getJson('/api/v1/inventario/valorizado?filtro_solo_con_valor=1')
            ->assertOk()
            ->assertJsonPath('data.detalle', []);
    }

    public function test_aisla_por_tenant(): void
    {
        $this->prepararNegocio(['reportes.ver']);
        InventarioStock::query()->delete();
        Kardex::query()->delete();
        $variante = ProductoVariante::factory()->create(['producto_id' => $this->producto->id]);
        InventarioStock::factory()->create(['sucursal_id' => $this->sucursal->id, 'variante_id' => $variante->id, 'stock_actual' => '2.000', 'costo_promedio' => '3.00']);
        $otro = Tenant::create(['nombre' => 'Otro', 'pais' => 'MX', 'activo' => true]);
        $this->actingAs($this->usuario);

        $this->getJson('/api/v1/inventario/valorizado')
            ->assertOk()
            ->assertJsonPath('data.totales.variantes', 1);
    }
}
