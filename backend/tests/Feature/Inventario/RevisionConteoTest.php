<?php

declare(strict_types=1);

namespace Tests\Feature\Inventario;

use App\Modules\Inventario\Models\ConteoInventario;
use App\Modules\Inventario\Models\ConteoInventarioLinea;
use App\Modules\Inventario\Models\InventarioStock;
use App\Modules\Inventario\Models\Producto;
use App\Modules\Inventario\Models\ProductoVariante;
use App\Modules\Nucleo\Models\Permiso;
use App\Modules\Nucleo\Models\Rol;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Support\PreparaArq04b;
use Tests\TestCase;

final class RevisionConteoTest extends TestCase
{
    use PreparaArq04b, RefreshDatabase;

    public function test_la_revision_valoriza_la_diferencia_y_cuenta_los_productos_no_capturados(): void
    {
        $negocio = $this->negocio04b();
        $usuario = $negocio['usuario'];
        $tenant = $negocio['tenant'];
        $sucursal = $negocio['sucursal'];
        $variante = $negocio['variante'];
        $negocio['stock']->update(['costo_promedio' => 4]);
        $otroProducto = Producto::factory()->for($tenant)->create();
        $otraVariante = ProductoVariante::factory()->for($otroProducto)->create();
        InventarioStock::factory()->create([
            'variante_id' => $otraVariante->id, 'sucursal_id' => $sucursal->id, 'stock_actual' => 7,
        ]);
        $rol = Rol::factory()->for($tenant)->create();
        $ver = Permiso::firstOrCreate(['nombre' => 'inventario.ver'], ['modulo' => 'inventario', 'accion' => 'ver']);
        $rol->permisos()->attach($ver);
        $usuario->roles()->attach($rol);
        $conteo = ConteoInventario::factory()->create([
            'tenant_id' => $tenant->id, 'sucursal_id' => $sucursal->id, 'creado_por' => $usuario->id,
        ]);
        $linea = ConteoInventarioLinea::factory()->create([
            'conteo_id' => $conteo->id, 'variante_id' => $variante->id, 'existencia_al_capturar' => 10, 'contado' => 8,
        ]);

        $ruta = "/api/v1/inventario/conteos/{$conteo->ulid}/revision";
        $this->actingAs($usuario)->getJson($ruta)->assertOk()
            ->assertJsonPath('data.productos_no_contados', 1)
            ->assertJsonMissingPath('data.resumen')->assertJsonMissingPath('data.lineas');
        $rol->permisos()->attach(Permiso::firstOrCreate(
            ['nombre' => 'inventario.aplicar_conteo'], ['modulo' => 'inventario', 'accion' => 'aplicar_conteo'],
        ));
        $this->getJson($ruta)->assertOk()
            ->assertJsonPath('data.lineas.0.id', $linea->ulid)
            ->assertJsonPath('data.lineas.0.cantidad_diferencia', '-2.000')
            ->assertJsonPath('data.lineas.0.valor', '-8.00')
            ->assertJsonPath('data.resumen.valor_faltante', '8.00')
            ->assertJsonPath('data.productos_no_contados', 1);
        $this->assertSame('borrador', $conteo->refresh()->estado);
        $this->assertSame(10, $negocio['stock']->refresh()->stock_actual);
        $this->assertDatabaseMissing('kardex', ['motivo' => 'conteo']);
    }
}
