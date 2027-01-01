<?php

declare(strict_types=1);

namespace Tests\Feature\Reportes;

use App\Modules\Inventario\Models\Kardex;
use App\Modules\Inventario\Models\Producto;
use App\Modules\Inventario\Models\ProductoVariante;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Tenant;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\Support\PreparaNegocio;
use Tests\TestCase;

final class KardexGeneralTest extends TestCase
{
    use PreparaNegocio;
    use RefreshDatabase;

    public function test_permiso_y_tenant(): void
    {
        $this->prepararNegocio([]);
        $this->actingAs($this->usuario)->getJson('/api/v1/inventario/kardex')->assertForbidden();

        $this->prepararNegocio(['reportes.ver']);
        Kardex::query()->delete();
        Kardex::factory()->create(['sucursal_id' => $this->sucursal->id, 'variante_id' => $this->variante->id, 'fecha' => now()]);
        $b = Tenant::create(['nombre' => 'B', 'pais' => 'MX', 'activo' => true]);
        $sb = Sucursal::create(['tenant_id' => $b->id, 'nombre' => 'B']);
        $pb = Producto::factory()->create(['tenant_id' => $b->id]);
        $vb = ProductoVariante::factory()->create(['producto_id' => $pb->id]);
        Kardex::factory()->create(['sucursal_id' => $sb->id, 'variante_id' => $vb->id, 'fecha' => now()]);
        $this->actingAs($this->usuario)->getJson('/api/v1/inventario/kardex')->assertOk()->assertJsonPath('meta.total', 1);
    }

    public function test_compara_con_kardex_por_variante(): void
    {
        $this->prepararNegocio(['reportes.ver', 'inventario.ver']);
        Kardex::query()->delete();
        $mov = Kardex::factory()->create(['sucursal_id' => $this->sucursal->id, 'variante_id' => $this->variante->id, 'tipo' => 'salida', 'cantidad' => '2.000', 'stock_despues' => '8.000', 'fecha' => now()]);
        $this->actingAs($this->usuario);
        $general = $this->getJson('/api/v1/inventario/kardex')->assertOk()->json('data.detalle.0');
        $porVariante = $this->getJson('/api/v1/producto-variantes/'.$this->variante->id.'/kardex')->assertOk()->json('data.0');
        self::assertSame($porVariante['id'], $general['id']);
        self::assertSame('-2.000', $general['cantidad']);
        self::assertSame($porVariante['stock_despues'], $general['stock_despues']);
        self::assertSame($mov->id, $general['id']);
    }

    public function test_sucursal_filtros_orden_pagina_y_exportacion(): void
    {
        // Corrección (PRO-01, autorizada por el responsable): fecha fija; con la fecha real, del 1 al 3 de
        // cada mes (o al cambiar de año) los datos de prueba caen fuera del periodo por defecto.
        $this->travelTo('2026-12-15 12:00:00');
        $this->prepararNegocio(['reportes.ver']);
        Kardex::query()->delete();
        foreach ([1, 2, 3] as $i) {
            Kardex::factory()->create(['sucursal_id' => $this->sucursal->id, 'variante_id' => $this->variante->id, 'fecha' => now()->subDays($i)]);
        }
        $otra = Sucursal::create(['tenant_id' => $this->tenant->id, 'nombre' => 'Otra']);
        Kardex::factory()->create(['sucursal_id' => $otra->id, 'variante_id' => $this->variante->id, 'fecha' => now()]);
        $this->actingAs($this->usuario);
        $this->getJson('/api/v1/inventario/kardex?rows=1&page=2')->assertOk()->assertJsonPath('meta.total', 3)->assertJsonCount(1, 'data.detalle');
        $this->getJson('/api/v1/inventario/kardex?sucursal_id='.$otra->id)->assertOk()->assertJsonPath('meta.total', 3)->assertJsonPath('data.detalle.0.sucursal_nombre', $this->sucursal->nombre);
    }

    public function test_no_crece_consultas_con_filas(): void
    {
        $this->prepararNegocio(['reportes.ver']);
        Kardex::query()->delete();
        for ($i = 1; $i <= 20; $i++) {
            Kardex::factory()->create(['sucursal_id' => $this->sucursal->id, 'variante_id' => $this->variante->id, 'referencia_tabla' => $i % 2 === 0 ? 'ventas' : 'compras', 'referencia_id' => $i, 'fecha' => now()]);
        }
        $this->actingAs($this->usuario);
        DB::flushQueryLog();
        DB::enableQueryLog();
        $this->getJson('/api/v1/inventario/kardex?rows=100')->assertOk();
        $consultas = count(DB::getQueryLog());
        DB::disableQueryLog();
        self::assertLessThanOrEqual(25, $consultas, 'Consultas: '.$consultas);
    }

    public function test_sucursal_ajena_se_ignora_sin_todas(): void
    {
        $this->prepararNegocio(['reportes.ver']);
        Kardex::query()->delete();
        Kardex::factory()->create(['sucursal_id' => $this->sucursal->id, 'variante_id' => $this->variante->id, 'fecha' => now()]);
        $otra = Sucursal::create(['tenant_id' => $this->tenant->id, 'nombre' => 'Otra']);
        Kardex::factory()->create(['sucursal_id' => $otra->id, 'variante_id' => $this->variante->id, 'fecha' => now()]);
        $this->actingAs($this->usuario);
        $this->getJson('/api/v1/inventario/kardex?sucursal_id='.$otra->id)->assertOk()->assertJsonPath('meta.total', 1)->assertJsonPath('data.detalle.0.sucursal_nombre', $this->sucursal->nombre);
    }

    public function test_sucursales_todas_filtra_y_sin_filtro_ve_todas(): void
    {
        $this->prepararNegocio(['reportes.ver', 'sucursales.todas']);
        Kardex::query()->delete();
        Kardex::factory()->create(['sucursal_id' => $this->sucursal->id, 'variante_id' => $this->variante->id, 'fecha' => now()]);
        $otra = Sucursal::create(['tenant_id' => $this->tenant->id, 'nombre' => 'Otra']);
        Kardex::factory()->create(['sucursal_id' => $otra->id, 'variante_id' => $this->variante->id, 'fecha' => now()]);
        $this->actingAs($this->usuario);
        $this->getJson('/api/v1/inventario/kardex')->assertOk()->assertJsonPath('meta.total', 2);
        $this->getJson('/api/v1/inventario/kardex?sucursal_id='.$otra->id)->assertOk()->assertJsonPath('meta.total', 1)->assertJsonPath('data.detalle.0.sucursal_nombre', 'Otra');
    }

    public function test_rango_invalido_y_servicios(): void
    {
        $this->prepararNegocio(['reportes.ver']);
        Kardex::query()->delete();
        $servicio = Producto::factory()->create(['tenant_id' => $this->tenant->id, 'tipo' => 'servicio']);
        $v = ProductoVariante::factory()->create(['producto_id' => $servicio->id]);
        Kardex::factory()->create(['sucursal_id' => $this->sucursal->id, 'variante_id' => $v->id, 'fecha' => now()]);
        $this->actingAs($this->usuario);
        $this->getJson('/api/v1/inventario/kardex?desde=2026-01-01&hasta=2027-03-01')->assertStatus(422);
        $this->getJson('/api/v1/inventario/kardex')->assertOk()->assertJsonPath('meta.total', 0);
    }
}
