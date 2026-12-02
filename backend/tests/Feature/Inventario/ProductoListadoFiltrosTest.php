<?php

namespace Tests\Feature\Inventario;

use App\Modules\Inventario\Database\Factories\ProductoVarianteFactory;
use App\Modules\Inventario\Models\Categoria;
use App\Modules\Inventario\Models\InventarioStock;
use App\Modules\Inventario\Models\Producto;
use App\Modules\Inventario\Models\ProductoVariante;
use App\Modules\Nucleo\Models\Permiso;
use App\Modules\Nucleo\Models\Rol;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Tenant;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Services\TenantContext;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProductoListadoFiltrosTest extends TestCase
{
    use RefreshDatabase;

    /** @return array{tenant: Tenant, sucursal: Sucursal, usuario: Usuario} */
    private function contexto(): array
    {
        $tenant = Tenant::factory()->create();
        app(TenantContext::class)->set($tenant);
        $sucursal = Sucursal::factory()->create(['tenant_id' => $tenant->id]);
        $usuario = Usuario::factory()->create(['tenant_id' => $tenant->id, 'sucursal_id' => $sucursal->id]);
        $rol = Rol::factory()->create(['tenant_id' => $tenant->id]);
        $permiso = Permiso::firstOrCreate(
            ['nombre' => 'inventario.ver'],
            ['modulo' => 'inventario', 'accion' => 'ver'],
        );
        $rol->permisos()->attach($permiso->id);
        $usuario->roles()->attach($rol->id);
        $this->actingAs($usuario);

        return ['tenant' => $tenant, 'sucursal' => $sucursal, 'usuario' => $usuario];
    }

    private function producto(int $tenantId, array $atributos = []): Producto
    {
        return Producto::factory()->create(['tenant_id' => $tenantId, ...$atributos]);
    }

    private function varianteConStock(Producto $producto, Sucursal $sucursal, float $stock): ProductoVariante
    {
        $variante = ProductoVariante::factory()->create(['producto_id' => $producto->id]);
        InventarioStock::create([
            'sucursal_id' => $sucursal->id,
            'variante_id' => $variante->id,
            'stock_actual' => $stock,
            'stock_minimo' => 0,
        ]);

        return $variante;
    }

    public function test_rango_numerico_limita_el_precio_y_expone_los_parametros_aplicados(): void
    {
        $ctx = $this->contexto();
        $barato = $this->producto($ctx['tenant']->id, ['nombre' => 'Barato', 'precio_venta' => 50]);
        $medio = $this->producto($ctx['tenant']->id, ['nombre' => 'Medio', 'precio_venta' => 150]);
        $caro = $this->producto($ctx['tenant']->id, ['nombre' => 'Caro', 'precio_venta' => 250]);

        $respuesta = $this->getJson('/api/v1/productos?filtro_precio_venta_min=100&filtro_precio_venta_max=200');

        $respuesta->assertOk()
            ->assertJsonPath('meta.filtros_aplicados.precio_venta_min', '100')
            ->assertJsonPath('meta.filtros_aplicados.precio_venta_max', '200');
        $ids = array_column($respuesta->json('data'), 'id');
        $this->assertSame([$medio->id], $ids);
        $this->assertNotContains($barato->id, $ids);
        $this->assertNotContains($caro->id, $ids);
    }

    public function test_relacion_filtra_solo_ids_del_tenant_y_otro_tenant_no_filtra(): void
    {
        $ctx = $this->contexto();
        $categoriaPropia = Categoria::factory()->create(['tenant_id' => $ctx['tenant']->id, 'nombre' => 'Bebidas']);
        $categoriaOtra = Categoria::factory()->create(['tenant_id' => $ctx['tenant']->id, 'nombre' => 'Botanas']);
        $productoPropio = $this->producto($ctx['tenant']->id, ['nombre' => 'Agua', 'categoria_id' => $categoriaPropia->id]);
        $this->producto($ctx['tenant']->id, ['nombre' => 'Papas', 'categoria_id' => $categoriaOtra->id]);

        $this->getJson('/api/v1/productos?filtro_categoria_id='.$categoriaPropia->id)
            ->assertOk()
            ->assertJsonPath('meta.filtros_aplicados.categoria_id', (string) $categoriaPropia->id)
            ->assertJsonPath('data.0.id', $productoPropio->id)
            ->assertJsonCount(1, 'data');

        $otroTenant = Tenant::factory()->create();
        $categoriaAjena = Categoria::factory()->create(['tenant_id' => $otroTenant->id, 'nombre' => 'Ajena']);
        $productoAjeno = $this->producto($otroTenant->id, ['nombre' => 'Ajeno', 'categoria_id' => $categoriaAjena->id]);

        $respuesta = $this->getJson('/api/v1/productos?filtro_categoria_id='.$categoriaAjena->id)->assertOk();
        $ids = array_column($respuesta->json('data'), 'id');

        $this->assertSame(0, $respuesta->json('meta.total'));
        $this->assertSame([], $ids);
        $this->assertArrayNotHasKey('categoria_id', $respuesta->json('meta.filtros_aplicados'));
    }

    public function test_busqueda_q_encuentra_por_nombre_y_codigo_de_barras_de_la_variante(): void
    {
        $ctx = $this->contexto();
        $porNombre = $this->producto($ctx['tenant']->id, ['nombre' => 'Café molido único']);
        $porCodigo = $this->producto($ctx['tenant']->id, ['nombre' => 'Producto sin nombre clave']);
        ProductoVariante::factory()->create(['producto_id' => $porCodigo->id, 'codigo_barras' => 'SKU-H6B-UNICO']);

        $this->getJson('/api/v1/productos?q=molido')
            ->assertOk()
            ->assertJsonPath('data.0.id', $porNombre->id)
            ->assertJsonPath('meta.filtros_aplicados.q', 'molido');

        $this->getJson('/api/v1/productos?q=SKU-H6B-UNICO')
            ->assertOk()
            ->assertJsonPath('data.0.id', $porCodigo->id)
            ->assertJsonPath('meta.filtros_aplicados.q', 'SKU-H6B-UNICO');
    }

    public function test_filtro_nombre_legado_sigue_buscando_en_atributos_de_variante(): void
    {
        $ctx = $this->contexto();
        $producto = $this->producto($ctx['tenant']->id, ['nombre' => 'Playera']);
        ProductoVarianteFactory::asignarAtributos(
            ProductoVariante::factory()->create(['producto_id' => $producto->id]),
            ['Color' => 'Turquesa H6B'],
        );

        $this->getJson('/api/v1/productos?filtro_nombre=Turquesa H6B')
            ->assertOk()
            ->assertJsonPath('data.0.id', $producto->id)
            ->assertJsonPath('meta.filtros_aplicados.nombre', 'Turquesa H6B');
    }

    public function test_alcances_con_existencia_y_agotados(): void
    {
        $ctx = $this->contexto();
        $conExistencia = $this->producto($ctx['tenant']->id, ['nombre' => 'Con existencia']);
        $agotado = $this->producto($ctx['tenant']->id, ['nombre' => 'Agotado']);
        $this->varianteConStock($conExistencia, $ctx['sucursal'], 5);
        $this->varianteConStock($agotado, $ctx['sucursal'], 0);

        $this->getJson('/api/v1/productos?filtro_con_existencia=1')
            ->assertOk()
            ->assertJsonPath('data.0.id', $conExistencia->id)
            ->assertJsonPath('meta.filtros_aplicados.con_existencia', true);

        $this->getJson('/api/v1/productos?filtro_agotados=1')
            ->assertOk()
            ->assertJsonPath('data.0.id', $agotado->id)
            ->assertJsonPath('meta.filtros_aplicados.agotados', true);
    }

    public function test_orden_por_fecha_de_alta_y_filtros_por_defecto(): void
    {
        $ctx = $this->contexto();
        $antiguo = $this->producto($ctx['tenant']->id, ['nombre' => 'Antiguo']);
        $reciente = $this->producto($ctx['tenant']->id, ['nombre' => 'Reciente']);
        $inactivo = $this->producto($ctx['tenant']->id, ['nombre' => 'Inactivo', 'activo' => false]);
        $antiguo->forceFill(['created_at' => '2025-01-01 00:00:00'])->save();
        $reciente->forceFill(['created_at' => '2025-02-01 00:00:00'])->save();
        $inactivo->forceFill(['created_at' => '2025-03-01 00:00:00'])->save();

        $respuesta = $this->getJson('/api/v1/productos?sort_field=created_at&sort_order=desc')->assertOk();
        $this->assertSame([$reciente->id, $antiguo->id], array_column($respuesta->json('data'), 'id'));
        $this->assertSame(true, $respuesta->json('meta.filtros_aplicados.activo'));

        $todos = $this->getJson('/api/v1/productos?filtro_activo=')->assertOk();
        $this->assertSame(3, $todos->json('meta.total'));
        $this->assertArrayNotHasKey('activo', $todos->json('meta.filtros_aplicados'));
    }
}
