<?php

declare(strict_types=1);

namespace Tests\Feature\Reportes;

use App\Modules\Inventario\Models\Compra;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Services\FuenteConcesion;
use App\Modules\Nucleo\Services\FuenteConcesionLocal;
use App\Modules\Nucleo\Services\Planes;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\Support\PreparaNegocio;
use Tests\TestCase;

final class ReporteComprasTest extends TestCase
{
    use PreparaNegocio;
    use RefreshDatabase;

    private function compra(string $total, string $fecha, ?object $proveedor = null): Compra
    {
        return Compra::factory()->create(['tenant_id' => $this->tenant->id, 'proveedor_id' => $proveedor?->id ?? $this->proveedor->id, 'sucursal_id' => $this->sucursal->id, 'usuario_id' => $this->usuario->id, 'total' => $total, 'fecha' => $fecha]);
    }

    public function test_permiso_tenant_totales_grupo_orden_y_pagina(): void
    {
        $this->prepararNegocio([]);
        $this->actingAs($this->usuario)->getJson('/api/v1/compras/reporte')->assertForbidden();
        $this->prepararNegocio(['reportes.ver']);
        Compra::query()->delete();
        $this->compra('10.00', '2026-12-02 10:00:00');
        $this->compra('30.00', '2026-12-03 10:00:00');
        $this->compra('20.00', '2026-12-04 10:00:00');
        $this->actingAs($this->usuario);
        $this->getJson('/api/v1/compras/reporte?desde=2026-12-01&hasta=2026-12-31&rows=1&page=2')->assertOk()
            ->assertJsonPath('data.totales.compras', 3)->assertJsonPath('data.totales.total', '60.00')
            ->assertJsonPath('data.detalle.0.total', '30.00')->assertJsonPath('data.por_proveedor.0.compras', 3);
    }

    public function test_sucursal_y_filtros(): void
    {
        $this->prepararNegocio(['reportes.ver']);
        Compra::query()->delete();
        $this->compra('10.00', '2026-12-02 10:00:00');
        $otra = Sucursal::create(['tenant_id' => $this->tenant->id, 'nombre' => 'Otra']);
        Compra::factory()->create(['tenant_id' => $this->tenant->id, 'proveedor_id' => $this->proveedor->id, 'sucursal_id' => $otra->id, 'usuario_id' => $this->usuario->id, 'total' => '20.00', 'fecha' => '2026-12-03 10:00:00']);
        $this->actingAs($this->usuario);
        $this->getJson('/api/v1/compras/reporte?desde=2026-12-01&hasta=2026-12-31&sucursal_id='.$otra->id)->assertOk()->assertJsonPath('data.totales.compras', 1)->assertJsonPath('data.detalle.0.sucursal_nombre', $this->sucursal->nombre);
        $this->getJson('/api/v1/compras/reporte?desde=2026-12-01&hasta=2026-12-31&filtro_proveedor='.$this->proveedor->id)->assertOk()->assertJsonPath('data.totales.compras', 1);
    }

    public function test_feature_desactivada_rechaza_reporte_y_exportacion(): void
    {
        $this->prepararNegocio(['reportes.ver', 'reportes.exportar']);
        $this->app->bind(FuenteConcesion::class, FuenteConcesionLocal::class);
        config(['planes.concesiones.'.$this->tenant->id => ['plan_codigo' => 'a_medida', 'features' => array_values(array_diff([...Planes::BASICO, ...Planes::AVANZADO, ...Planes::PRO], ['compras_proveedores'])), 'cuotas' => ['terminales' => 5, 'sucursales' => 1]]]);
        $this->actingAs($this->usuario);
        $this->getJson('/api/v1/compras/reporte')->assertForbidden()->assertJsonPath('error_code', 'feature_no_concedida');
        $this->get('/api/v1/compras/reporte/exportar')->assertForbidden();
    }

    public function test_filtro_usuario_y_sucursales_todas(): void
    {
        $this->prepararNegocio(['reportes.ver', 'sucursales.todas']);
        Compra::query()->delete();
        $otro = Usuario::factory()->create(['tenant_id' => $this->tenant->id, 'sucursal_id' => $this->sucursal->id]);
        $this->compra('10.00', '2026-12-02 10:00:00');
        Compra::factory()->create(['tenant_id' => $this->tenant->id, 'proveedor_id' => $this->proveedor->id, 'sucursal_id' => $this->sucursal->id, 'usuario_id' => $otro->id, 'total' => '20.00', 'fecha' => '2026-12-03 10:00:00']);
        $otra = Sucursal::create(['tenant_id' => $this->tenant->id, 'nombre' => 'Otra']);
        Compra::factory()->create(['tenant_id' => $this->tenant->id, 'proveedor_id' => $this->proveedor->id, 'sucursal_id' => $otra->id, 'usuario_id' => $this->usuario->id, 'total' => '30.00', 'fecha' => '2026-12-04 10:00:00']);
        $this->actingAs($this->usuario);
        $this->getJson('/api/v1/compras/reporte?desde=2026-12-01&hasta=2026-12-31&filtro_usuario='.$otro->id)->assertOk()->assertJsonPath('data.totales.compras', 1);
        $this->getJson('/api/v1/compras/reporte?desde=2026-12-01&hasta=2026-12-31')->assertOk()->assertJsonPath('data.totales.compras', 3);
        $this->getJson('/api/v1/compras/reporte?desde=2026-12-01&hasta=2026-12-31&sucursal_id='.$otra->id)->assertOk()->assertJsonPath('data.totales.compras', 1);
    }

    public function test_rango_invalido_y_exportacion(): void
    {
        $this->prepararNegocio(['reportes.ver', 'reportes.exportar']);
        $this->compra('10.00', '2026-12-02 10:00:00');
        $this->actingAs($this->usuario);
        $this->getJson('/api/v1/compras/reporte?desde=2026-01-01&hasta=2027-03-01')->assertStatus(422);
        $this->get('/api/v1/compras/reporte/exportar?desde=2026-12-01&hasta=2026-12-31')->assertOk()->assertHeader('content-type', 'text/csv; charset=UTF-8');
    }

    public function test_consultas_no_crecen_con_filas(): void
    {
        $this->prepararNegocio(['reportes.ver']);
        Compra::query()->delete();
        for ($i = 0; $i < 20; $i++) {
            $this->compra('1.00', '2026-12-02 10:00:00');
        }
        $this->actingAs($this->usuario);
        DB::flushQueryLog();
        DB::enableQueryLog();
        $this->getJson('/api/v1/compras/reporte?desde=2026-12-01&hasta=2026-12-31&rows=100')->assertOk();
        $n = count(DB::getQueryLog());
        DB::disableQueryLog();
        self::assertLessThanOrEqual(20, $n, 'Consultas: '.$n);
    }
}
