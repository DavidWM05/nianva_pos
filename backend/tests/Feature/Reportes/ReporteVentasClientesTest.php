<?php

declare(strict_types=1);

namespace Tests\Feature\Reportes;

use App\Modules\Crm\Models\Cliente;
use App\Modules\Devoluciones\Models\Devolucion;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Tpv\Models\Venta;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\Support\PreparaNegocio;
use Tests\TestCase;

final class ReporteVentasClientesTest extends TestCase
{
    use PreparaNegocio;
    use RefreshDatabase;

    public function test_cajeros_cuadra_con_reporte_de_ventas(): void
    {
        // Corrección (PRO-01, autorizada por el responsable): fecha fija; con la fecha real, del 1 al 3 de
        // cada mes (o al cambiar de año) los datos de prueba caen fuera del periodo por defecto.
        $this->travelTo('2026-12-15 12:00:00');
        $this->prepararNegocio(['reportes.ver']);
        $otro = Usuario::factory()->create(['tenant_id' => $this->tenant->id, 'sucursal_id' => $this->sucursal->id]);
        Venta::factory()->create(['tenant_id' => $this->tenant->id, 'sucursal_id' => $this->sucursal->id, 'usuario_id' => $this->usuario->id, 'total' => '100.00', 'fecha' => '2026-12-02 10:00:00']);
        Venta::factory()->create(['tenant_id' => $this->tenant->id, 'sucursal_id' => $this->sucursal->id, 'usuario_id' => $otro->id, 'total' => '50.00', 'fecha' => '2026-12-03 10:00:00']);
        Venta::factory()->create(['tenant_id' => $this->tenant->id, 'sucursal_id' => $this->sucursal->id, 'usuario_id' => $otro->id, 'total' => '30.00', 'estado' => 'anulada', 'fecha' => '2026-12-04 10:00:00']);
        Devolucion::factory()->create(['tenant_id' => $this->tenant->id, 'sucursal_id' => $this->sucursal->id, 'usuario_id' => $this->usuario->id, 'tipo' => 'devolucion', 'monto_devolucion' => '10.00', 'monto_cambio' => '0.00', 'fecha' => '2026-12-05 10:00:00']);
        $this->actingAs($this->usuario);
        $cajeros = $this->getJson('/api/v1/ventas/reporte-cajeros?desde=2026-12-01&hasta=2026-12-31')->assertOk();
        $suma = array_sum(array_map(fn ($f) => (float) $f['total'], $cajeros->json('data.detalle')));
        $ventas = $this->getJson('/api/v1/ventas/reporte?desde=2026-12-01&hasta=2026-12-31')->assertOk();
        self::assertSame((float) $ventas->json('data.total_ventas'), $suma);
        $this->assertGreaterThan(0, $cajeros->json('meta.total'));
    }

    public function test_clientes_frecuentes_excluye_publico_y_sin_cliente(): void
    {
        $this->prepararNegocio(['reportes.ver']);
        $cliente = Cliente::factory()->create(['tenant_id' => $this->tenant->id, 'nombre' => 'Ana']);
        $publico = Cliente::factory()->create(['tenant_id' => $this->tenant->id, 'nombre' => 'Publico en general', 'es_sistema' => true]);
        Venta::factory()->create(['tenant_id' => $this->tenant->id, 'cliente_id' => $cliente->id, 'sucursal_id' => $this->sucursal->id, 'usuario_id' => $this->usuario->id, 'total' => '10.00', 'fecha' => '2026-12-02 10:00:00']);
        Venta::factory()->create(['tenant_id' => $this->tenant->id, 'cliente_id' => $publico->id, 'sucursal_id' => $this->sucursal->id, 'usuario_id' => $this->usuario->id, 'total' => '20.00', 'fecha' => '2026-12-03 10:00:00']);
        $this->actingAs($this->usuario);
        $this->getJson('/api/v1/clientes/frecuentes?desde=2026-12-01&hasta=2026-12-31')->assertOk()->assertJsonPath('meta.total', 1)->assertJsonPath('data.detalle.0.cliente_nombre', 'Ana');
    }

    public function test_cliente_de_sistema_renombrado_sigue_excluido(): void
    {
        $this->prepararNegocio(['reportes.ver']);
        $sistema = Cliente::factory()->create(['tenant_id' => $this->tenant->id, 'nombre' => 'Cliente especial', 'es_sistema' => true]);
        $normal = Cliente::factory()->create(['tenant_id' => $this->tenant->id, 'nombre' => 'Ana']);
        Venta::factory()->create(['tenant_id' => $this->tenant->id, 'cliente_id' => $sistema->id, 'sucursal_id' => $this->sucursal->id, 'usuario_id' => $this->usuario->id, 'total' => '20.00', 'fecha' => '2026-12-02 10:00:00']);
        Venta::factory()->create(['tenant_id' => $this->tenant->id, 'cliente_id' => $normal->id, 'sucursal_id' => $this->sucursal->id, 'usuario_id' => $this->usuario->id, 'total' => '10.00', 'fecha' => '2026-12-03 10:00:00']);
        $this->actingAs($this->usuario);
        $this->getJson('/api/v1/clientes/frecuentes?desde=2026-12-01&hasta=2026-12-31')->assertOk()->assertJsonPath('meta.total', 1)->assertJsonPath('data.detalle.0.cliente_nombre', 'Ana');
    }

    public function test_filtros_sucursal_y_minimo(): void
    {
        $this->prepararNegocio(['reportes.ver', 'sucursales.todas']);
        $cliente = Cliente::factory()->create(['tenant_id' => $this->tenant->id, 'nombre' => 'Ana']);
        foreach ([1, 2] as $i) {
            Venta::factory()->create(['tenant_id' => $this->tenant->id, 'cliente_id' => $cliente->id, 'sucursal_id' => $this->sucursal->id, 'usuario_id' => $this->usuario->id, 'total' => '10.00', 'fecha' => '2026-12-0'.$i.' 10:00:00']);
        }
        $otra = Sucursal::create(['tenant_id' => $this->tenant->id, 'nombre' => 'Otra']);
        Venta::factory()->create(['tenant_id' => $this->tenant->id, 'cliente_id' => $cliente->id, 'sucursal_id' => $otra->id, 'usuario_id' => $this->usuario->id, 'total' => '5.00', 'fecha' => '2026-12-03 10:00:00']);
        $this->actingAs($this->usuario);
        $this->getJson('/api/v1/clientes/frecuentes?desde=2026-12-01&hasta=2026-12-31')->assertOk()->assertJsonPath('data.detalle.0.compras', 3);
        $this->getJson('/api/v1/clientes/frecuentes?desde=2026-12-01&hasta=2026-12-31&minimo_compras=3')->assertOk()->assertJsonPath('meta.total', 1);
        $this->getJson('/api/v1/clientes/frecuentes?desde=2026-12-01&hasta=2026-12-31&minimo_compras=4')->assertOk()->assertJsonPath('meta.total', 0);
    }

    public function test_sucursal_sin_todas_y_tenant(): void
    {
        $this->prepararNegocio(['reportes.ver']);
        $otra = Sucursal::create(['tenant_id' => $this->tenant->id, 'nombre' => 'Otra']);
        Venta::factory()->create(['tenant_id' => $this->tenant->id, 'sucursal_id' => $this->sucursal->id, 'usuario_id' => $this->usuario->id, 'total' => '10.00', 'fecha' => '2026-12-02 10:00:00']);
        Venta::factory()->create(['tenant_id' => $this->tenant->id, 'sucursal_id' => $otra->id, 'usuario_id' => $this->usuario->id, 'total' => '20.00', 'fecha' => '2026-12-03 10:00:00']);
        $this->actingAs($this->usuario);
        $this->getJson('/api/v1/ventas/reporte-cajeros?desde=2026-12-01&hasta=2026-12-31&sucursal_id='.$otra->id)->assertOk();
        $this->getJson('/api/v1/clientes/frecuentes?desde=2026-12-01&hasta=2026-12-31')->assertOk();
    }

    public function test_sucursales_todas_y_pagina(): void
    {
        $this->prepararNegocio(['reportes.ver', 'sucursales.todas']);
        $otra = Sucursal::create(['tenant_id' => $this->tenant->id, 'nombre' => 'Otra']);
        $cliente = Cliente::factory()->create(['tenant_id' => $this->tenant->id, 'nombre' => 'Ana']);
        foreach ([['1.00', '2026-12-02'], ['2.00', '2026-12-03'], ['3.00', '2026-12-04']] as [$total, $fecha]) {
            Venta::factory()->create(['tenant_id' => $this->tenant->id, 'cliente_id' => $cliente->id, 'sucursal_id' => $this->sucursal->id, 'usuario_id' => $this->usuario->id, 'total' => $total, 'fecha' => $fecha.' 10:00:00']);
        }
        $this->actingAs($this->usuario);
        $this->getJson('/api/v1/clientes/frecuentes?desde=2026-12-01&hasta=2026-12-31&rows=1&page=2')->assertOk()->assertJsonPath('meta.total', 1);
        $this->getJson('/api/v1/clientes/frecuentes?desde=2026-12-01&hasta=2026-12-31&sucursal_id='.$otra->id)->assertOk()->assertJsonPath('meta.total', 0);
    }

    public function test_consultas_constantes(): void
    {
        $this->prepararNegocio(['reportes.ver']);
        for ($i = 0; $i < 20; $i++) {
            Venta::factory()->create(['tenant_id' => $this->tenant->id, 'sucursal_id' => $this->sucursal->id, 'usuario_id' => $this->usuario->id, 'total' => '1.00', 'fecha' => '2026-12-02 10:00:00']);
        }
        $this->actingAs($this->usuario);
        DB::flushQueryLog();
        DB::enableQueryLog();
        $this->getJson('/api/v1/ventas/reporte-cajeros?desde=2026-12-01&hasta=2026-12-31&rows=100')->assertOk();
        $n = count(DB::getQueryLog());
        DB::disableQueryLog();
        self::assertLessThanOrEqual(20, $n, 'Consultas: '.$n);
    }

    public function test_permiso_rango_y_exportacion(): void
    {
        $this->prepararNegocio([]);
        $this->actingAs($this->usuario)->getJson('/api/v1/ventas/reporte-cajeros')->assertForbidden();
        $this->prepararNegocio(['reportes.ver', 'reportes.exportar']);
        $this->actingAs($this->usuario);
        $this->getJson('/api/v1/clientes/frecuentes?desde=2026-01-01&hasta=2027-03-01')->assertStatus(422);
        $this->get('/api/v1/ventas/reporte-cajeros/exportar?desde=2026-12-01&hasta=2026-12-31')->assertOk()->assertHeader('content-type', 'text/csv; charset=UTF-8');
    }
}
