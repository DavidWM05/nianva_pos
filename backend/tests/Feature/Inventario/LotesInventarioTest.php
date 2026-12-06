<?php

declare(strict_types=1);

namespace Tests\Feature\Inventario;

use App\Aplicacion\Configuracion\AplicarPerfilGiro;
use App\Aplicacion\Inventario\CargarStockInicial;
use App\Modules\Inventario\Dtos\CargaInicialInventarioDto;
use App\Modules\Inventario\Models\InventarioLote;
use App\Modules\Inventario\Models\InventarioStock;
use App\Modules\Inventario\Models\Producto;
use App\Modules\Inventario\Models\ProductoVariante;
use App\Modules\Inventario\Models\Proveedor;
use App\Modules\Nucleo\Models\Permiso;
use App\Modules\Nucleo\Models\Rol;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Tenant;
use App\Modules\Nucleo\Models\Usuario;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

final class LotesInventarioTest extends TestCase
{
    use RefreshDatabase;

    private function prepararCompra(bool $encender = true): array
    {
        $tenant = Tenant::factory()->create();
        $sucursal = Sucursal::factory()->for($tenant)->create();
        $usuario = Usuario::factory()->for($tenant)->for($sucursal)->create();
        $rol = Rol::factory()->create(['tenant_id' => $tenant->id]);
        foreach (['compras.crear', 'inventario.editar', 'inventario.ver', 'configuracion.editar'] as $permiso) {
            [$modulo, $accion] = explode('.', $permiso);
            $rol->permisos()->attach(Permiso::firstOrCreate(
                ['nombre' => $modulo.'.'.$accion],
                ['modulo' => $modulo, 'accion' => $accion],
            ));
        }
        $usuario->roles()->attach($rol);
        $proveedor = Proveedor::factory()->for($tenant)->create();
        $producto = Producto::factory()->for($tenant)->create();
        $variante = ProductoVariante::factory()->for($producto)->create();

        $this->actingAs($usuario);
        if ($encender) {
            $this->putJson("/api/v1/productos/{$producto->id}", [
                'nombre' => $producto->nombre,
                'maneja_lotes' => true,
            ])->assertOk();
        }

        return [$proveedor, $variante, $sucursal, $usuario];
    }

    public function test_comprar_un_producto_con_lotes_exige_datos_de_lote(): void
    {
        [$proveedor, $variante] = $this->prepararCompra();
        $this->postJson('/api/v1/compras', [
            'proveedor_id' => $proveedor->id,
            'items' => [['variante_id' => $variante->id, 'cantidad' => 2, 'precio_compra' => 10]],
        ])->assertUnprocessable()->assertJsonPath('error_code', 'lote_requerido');
    }

    public function test_compra_por_mes_reutiliza_el_lote_y_conserva_el_invariante(): void
    {
        [$proveedor, $variante, $sucursal] = $this->prepararCompra();
        foreach ([2, 3] as $cantidad) {
            $this->postJson('/api/v1/compras', [
                'proveedor_id' => $proveedor->id,
                'items' => [[
                    'variante_id' => $variante->id,
                    'cantidad' => $cantidad,
                    'precio_compra' => 10,
                    'fecha_caducidad' => '2027-02',
                ]],
            ])->assertCreated();
        }
        $this->assertDatabaseCount('inventario_lotes', 1);
        $this->assertDatabaseHas('inventario_lotes', [
            'sucursal_id' => $sucursal->id,
            'variante_id' => $variante->id,
            'codigo' => null,
            'fecha_caducidad' => '2027-02-28',
            'caducidad_precision' => 'mes',
            'cantidad' => 5,
        ]);
        $this->assertDatabaseHas('inventario_stock', [
            'sucursal_id' => $sucursal->id,
            'variante_id' => $variante->id,
            'stock_actual' => 5,
        ]);
    }

    public function test_encender_con_existencia_crea_sin_lote_y_apagar_con_existencia_se_rechaza(): void
    {
        [, $variante, $sucursal] = $this->prepararCompra(false);
        InventarioStock::factory()->create([
            'sucursal_id' => $sucursal->id,
            'variante_id' => $variante->id,
            'stock_actual' => 7,
        ]);
        $producto = $variante->producto()->firstOrFail();
        $ruta = "/api/v1/productos/{$producto->id}";
        $this->putJson($ruta, ['nombre' => $producto->nombre, 'maneja_lotes' => true])->assertOk();
        $this->assertDatabaseHas('inventario_lotes', [
            'sucursal_id' => $sucursal->id,
            'variante_id' => $variante->id,
            'codigo' => null,
            'fecha_caducidad' => null,
            'cantidad' => 7,
        ]);
        $this->putJson($ruta, ['nombre' => $producto->nombre, 'maneja_lotes' => false])
            ->assertUnprocessable()
            ->assertJsonPath('error_code', 'producto_con_existencia_en_lotes');
    }

    public function test_carga_inicial_sin_datos_crea_un_lote_sin_codigo_ni_fecha(): void
    {
        [, $variante, $sucursal, $usuario] = $this->prepararCompra();
        $kardex = app(CargarStockInicial::class)->ejecutar(
            new CargaInicialInventarioDto($variante->id, $sucursal->id, 4, $usuario->id),
        );
        $this->assertDatabaseHas('inventario_lotes', [
            'id' => $kardex->getAttribute('lote_id'),
            'sucursal_id' => $sucursal->id,
            'variante_id' => $variante->id,
            'codigo' => null,
            'fecha_caducidad' => null,
            'cantidad' => 4,
        ]);
    }

    public function test_la_salida_manual_permite_descontar_del_lote_caducado(): void
    {
        [$proveedor, $variante, $sucursal] = $this->prepararCompra();
        $this->postJson('/api/v1/compras', [
            'proveedor_id' => $proveedor->id,
            'items' => [[
                'variante_id' => $variante->id, 'cantidad' => 5,
                'precio_compra' => 10, 'fecha_caducidad' => '2020-01-01',
            ]],
        ])->assertCreated();
        $lote = InventarioLote::query()->sole();
        $datos = ['variante_id' => $variante->id, 'tipo' => 'salida', 'cantidad' => 2, 'motivo' => 'merma'];
        $this->postJson('/api/v1/inventario/movimientos', $datos)
            ->assertUnprocessable()->assertJsonPath('error_code', 'lote_requerido');
        $this->postJson('/api/v1/inventario/movimientos', $datos + ['lote_id' => $lote->ulid])
            ->assertCreated();
        $this->assertDatabaseHas('inventario_lotes', ['id' => $lote->id, 'cantidad' => 3]);
        $this->assertDatabaseHas('inventario_stock', [
            'sucursal_id' => $sucursal->id, 'variante_id' => $variante->id, 'stock_actual' => 3,
        ]);
    }

    public function test_listado_filtra_caducidad_producto_variante_y_sucursal(): void
    {
        $this->travelTo(now()->setDate(2026, 10, 1)->setTime(12, 0));
        [, $variante, $sucursal, $usuario] = $this->prepararCompra();
        $datos = ['tenant_id' => $usuario->tenant_id, 'sucursal_id' => $sucursal->id, 'variante_id' => $variante->id];
        foreach ([
            ['codigo' => 'VENCIDO', 'fecha_caducidad' => '2026-09-30'],
            ['codigo' => 'PROXIMO', 'fecha_caducidad' => '2026-10-05'],
            ['codigo' => 'FUERA', 'fecha_caducidad' => '2026-11-15'],
            ['codigo' => 'AGOTADO', 'cantidad' => 0, 'fecha_caducidad' => '2026-10-02'],
        ] as $lote) {
            InventarioLote::factory()->create($datos + $lote);
        }
        $otraSucursal = Sucursal::factory()->create(['tenant_id' => $usuario->tenant_id]);
        InventarioLote::factory()->create(['sucursal_id' => $otraSucursal->id] + $datos);
        InventarioLote::factory()->create();
        $url = '/api/v1/inventario/lotes';
        $this->getJson($url)->assertOk()->assertJsonCount(3, 'data')->assertJsonPath('data.0.codigo', 'VENCIDO');
        $this->getJson($url.'?filtro_caducados=1')->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.codigo', 'VENCIDO');
        $this->getJson($url.'?filtro_por_caducar=1')->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.codigo', 'PROXIMO');
        $this->getJson($url.'?filtro_incluir_agotados=1&filtro_producto_id='.$variante->producto_id)->assertOk()->assertJsonCount(4, 'data');
        $this->getJson($url.'?filtro_variante_id='.$variante->id.'&filtro_sucursal_id='.$otraSucursal->id)->assertOk()->assertJsonCount(3, 'data');
    }

    public function test_aplicar_giro_publica_su_aviso_de_caducidad_y_permite_editarlo(): void
    {
        [, , , $usuario] = $this->prepararCompra(false);
        app(AplicarPerfilGiro::class)->ejecutar($usuario->tenant_id, 'ferreteria');
        $configuracion = $this->getJson('/api/v1/configuracion')->assertOk()->assertJsonPath('data.dias_aviso_caducidad', 90);
        $this->putJson('/api/v1/configuracion', array_replace($configuracion->json('data'), ['dias_aviso_caducidad' => 20]))
            ->assertOk()->assertJsonPath('data.dias_aviso_caducidad', 20);
    }

    public function test_el_indice_unico_rechaza_un_lote_duplicado_aunque_falte_la_fecha(): void
    {
        [, $variante, $sucursal, $usuario] = $this->prepararCompra();
        $datos = [
            'tenant_id' => $usuario->tenant_id, 'sucursal_id' => $sucursal->id,
            'variante_id' => $variante->id, 'codigo' => 'Lote-1', 'fecha_caducidad' => null,
        ];
        InventarioLote::factory()->create($datos);
        InventarioLote::factory()->create(array_replace($datos, ['codigo' => 'LOTE-1']));
        $this->expectException(UniqueConstraintViolationException::class);
        InventarioLote::factory()->create($datos);
    }
}
