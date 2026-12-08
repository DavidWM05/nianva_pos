<?php

declare(strict_types=1);

namespace Tests\Feature\Inventario;

use App\Modules\Configuracion\Models\ConfiguracionTenant;
use App\Modules\Inventario\Models\InventarioStock;
use App\Modules\Inventario\Models\Kardex;
use App\Modules\Inventario\Models\Producto;
use App\Modules\Inventario\Models\ProductoVariante;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\Support\PreparaNegocio;
use Tests\TestCase;

/**
 * D4: alta rápida desde el TPV y la compra (D15–D17). Crea el producto con su variante única y,
 * con inventario.editar, la existencia en tienda como saldo inicial de la sucursal del usuario.
 */
final class AltaRapidaProductoTest extends TestCase
{
    use PreparaNegocio;
    use RefreshDatabase;

    private function alta(array $datos, ?string $llave = null)
    {
        return $this->postJson('/api/v1/productos/rapido', $datos, ['Idempotency-Key' => $llave ?? (string) Str::ulid()]);
    }

    public function test_alta_inventariable_con_existencia_carga_el_saldo_inicial_en_la_sucursal_del_usuario(): void
    {
        $this->prepararNegocio(['inventario.crear', 'inventario.editar']);
        $this->actingAs($this->usuario);

        $respuesta = $this->alta([
            'nombre' => 'Refresco 600', 'tipo' => 'inventariable', 'precio_venta' => '18.50', 'precio_compra' => '12.00',
            'codigo_barras' => '7501234500001', 'existencia' => '6',
        ])->assertCreated()
            ->assertJsonPath('data.nombre', 'Refresco 600')
            ->assertJsonPath('data.tipo', 'inventariable')
            ->assertJsonPath('data.codigo_barras', '7501234500001')
            ->assertJsonPath('data.precio_venta', '18.50')
            ->assertJsonPath('data.existencia', '6.000');

        $variante = ProductoVariante::query()->findOrFail($respuesta->json('data.variante_id'));
        $this->assertSame($respuesta->json('data.id'), $variante->producto_id);
        $stock = InventarioStock::query()->where('variante_id', $variante->id)->sole();
        $this->assertSame($this->usuario->sucursal_id, $stock->sucursal_id);
        $this->assertEquals(6, $stock->stock_actual);
        $kardex = Kardex::query()->where('variante_id', $variante->id)->sole();
        $this->assertSame('saldo_inicial', $kardex->getAttribute('motivo'));
        $this->assertEquals(12, $stock->getAttribute('costo_promedio'));
    }

    public function test_alta_de_servicio_sin_existencia_con_costo_cero(): void
    {
        $this->prepararNegocio(['inventario.crear', 'inventario.editar']);
        $this->actingAs($this->usuario);

        $respuesta = $this->alta(['nombre' => 'Copia carta', 'tipo' => 'servicio', 'precio_venta' => '2.00', 'precio_compra' => '0'])
            ->assertCreated()
            ->assertJsonPath('data.tipo', 'servicio')
            ->assertJsonPath('data.existencia', null);
        $this->assertDatabaseMissing('inventario_stock', ['variante_id' => $respuesta->json('data.variante_id')]);

        $this->alta(['nombre' => 'Engargolado', 'tipo' => 'servicio', 'precio_venta' => '30.00', 'precio_compra' => '0', 'existencia' => '3'])
            ->assertUnprocessable()->assertJsonValidationErrors('existencia');
        $this->alta(['nombre' => 'Enmicado', 'tipo' => 'servicio', 'precio_venta' => '15.00'])
            ->assertUnprocessable()->assertJsonValidationErrors('precio_compra');
    }

    public function test_sin_inventario_editar_crea_el_producto_pero_no_puede_cargar_existencia(): void
    {
        $this->prepararNegocio(['inventario.crear']);
        $this->actingAs($this->usuario);

        $this->alta(['nombre' => 'Galletas', 'tipo' => 'inventariable', 'precio_venta' => '20', 'precio_compra' => '11', 'existencia' => '4'])
            ->assertForbidden();
        $this->assertDatabaseMissing('productos', ['nombre' => 'Galletas']);

        $this->alta(['nombre' => 'Galletas', 'tipo' => 'inventariable', 'precio_venta' => '20', 'precio_compra' => '11'])
            ->assertCreated()->assertJsonPath('data.existencia', null);
    }

    public function test_codigo_duplicado_se_rechaza_y_vacio_se_genera_si_el_negocio_lo_pide(): void
    {
        $this->prepararNegocio(['inventario.crear']);
        $this->actingAs($this->usuario);
        $this->variante->update(['codigo_barras' => '750000000001']);

        $this->alta(['nombre' => 'Otro', 'tipo' => 'inventariable', 'precio_venta' => '5', 'precio_compra' => '3', 'codigo_barras' => '750000000001'])
            ->assertUnprocessable()->assertJsonValidationErrors('codigo_barras');

        ConfiguracionTenant::factory()->create(['tenant_id' => $this->tenant->id, 'codigo_barras_automatico' => true]);
        $codigo = $this->alta(['nombre' => 'Sin código', 'tipo' => 'inventariable', 'precio_venta' => '5', 'precio_compra' => '3'])
            ->assertCreated()->json('data.codigo_barras');
        $this->assertMatchesRegularExpression('/\A2\d{12}\z/', (string) $codigo);
    }

    public function test_el_reintento_con_la_misma_llave_no_duplica(): void
    {
        $this->prepararNegocio(['inventario.crear', 'inventario.editar']);
        $this->actingAs($this->usuario);
        $llave = (string) Str::ulid();
        $datos = ['nombre' => 'Pan dulce', 'tipo' => 'inventariable', 'precio_venta' => '9', 'precio_compra' => '4', 'existencia' => '10'];

        $primera = $this->alta($datos, $llave)->assertCreated()->json();
        $this->alta($datos, $llave)->assertCreated()->assertExactJson($primera);

        $this->assertSame(1, Producto::query()->where('nombre', 'Pan dulce')->count());
        $this->assertSame(1, Kardex::query()->where('variante_id', $primera['data']['variante_id'])->count());
    }

    public function test_el_margen_objetivo_se_guarda_y_se_publica_a_inventario(): void
    {
        $this->prepararNegocio(['configuracion.ver', 'configuracion.editar']);
        $this->actingAs($this->usuario);
        ConfiguracionTenant::factory()->create(['tenant_id' => $this->tenant->id, 'tasa_iva_default' => '16']);

        $this->getJson('/api/v1/configuracion/publica?inventario=1')->assertOk()
            ->assertJsonPath('margen_objetivo', null)
            ->assertJsonPath('tasa_iva_default', '16.0000');

        $base = $this->getJson('/api/v1/configuracion')->assertOk()->json('data');
        $this->putJson('/api/v1/configuracion', [...$base, 'margen_objetivo' => '35'])->assertOk()
            ->assertJsonPath('data.margen_objetivo', '35.00');
        $this->getJson('/api/v1/configuracion/publica?inventario=1')->assertJsonPath('margen_objetivo', '35.00');

        $this->putJson('/api/v1/configuracion', [...$base, 'margen_objetivo' => '100'])
            ->assertUnprocessable()->assertJsonValidationErrors('margen_objetivo');
        $this->putJson('/api/v1/configuracion', [...$base, 'margen_objetivo' => null])->assertOk()
            ->assertJsonPath('data.margen_objetivo', null);
    }
}
