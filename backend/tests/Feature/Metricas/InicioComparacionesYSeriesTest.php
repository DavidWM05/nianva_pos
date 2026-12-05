<?php

declare(strict_types=1);

namespace Tests\Feature\Metricas;

use App\Modules\Gastos\Models\Gasto;
use App\Modules\Metricas\Services\CalendarioMetricas;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Tenant;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Tpv\Models\Venta;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Symfony\Component\Clock\MockClock;
use Tests\Support\PreparaNegocio;
use Tests\TestCase;

/**
 * UI-22 (UI19-I4): el Inicio compara el día con el mismo día de la semana anterior y el mes con
 * el mismo tramo del mes anterior, y publica series de 7 días, 30 días y 12 meses con los días
 * sin ventas en cero. La zona del tenant sin configuración es America/Mexico_City (UTC-6).
 */
final class InicioComparacionesYSeriesTest extends TestCase
{
    use PreparaNegocio;
    use RefreshDatabase;

    public function test_el_dia_se_compara_con_el_mismo_dia_de_la_semana_anterior(): void
    {
        [$usuario, $sucursal] = $this->escenario(['reportes.ver'], '2026-06-16T18:00:00Z');
        $this->venta($sucursal, '150.00', '2026-06-16 17:00:00');
        $this->venta($sucursal, '50.00', '2026-06-16 17:30:00');
        $this->venta($sucursal, '100.00', '2026-06-09 17:00:00');
        $this->venta($sucursal, '999.00', '2026-06-15 17:00:00');

        $this->actingAs($usuario)->getJson('/api/v1/inicio/resumen')->assertOk()
            ->assertJsonPath('data.comparaciones.ventas_hoy.anterior', '100.00')
            ->assertJsonPath('data.comparaciones.ventas_hoy.variacion_porcentaje', '100.00')
            ->assertJsonPath('data.comparaciones.ventas_hoy.desde', '2026-06-09')
            ->assertJsonPath('data.comparaciones.ventas_hoy.hasta', '2026-06-09')
            ->assertJsonPath('data.comparaciones.tickets_hoy.anterior', 1)
            ->assertJsonPath('data.comparaciones.tickets_hoy.variacion_porcentaje', '100.00');
    }

    public function test_el_mes_se_compara_con_el_mismo_tramo_del_mes_anterior(): void
    {
        [$usuario, $sucursal] = $this->escenario(['reportes.ver'], '2026-06-05T18:00:00Z');
        $this->venta($sucursal, '300.00', '2026-06-02 17:00:00');
        $this->venta($sucursal, '100.00', '2026-05-03 17:00:00');
        $this->venta($sucursal, '100.00', '2026-05-05 17:00:00');
        $this->venta($sucursal, '500.00', '2026-05-06 17:00:00');

        $this->actingAs($usuario)->getJson('/api/v1/inicio/resumen')->assertOk()
            ->assertJsonPath('data.comparaciones.ventas_netas_comerciales_mes.anterior', '200.00')
            ->assertJsonPath('data.comparaciones.ventas_netas_comerciales_mes.variacion_porcentaje', '50.00')
            ->assertJsonPath('data.comparaciones.ventas_netas_comerciales_mes.desde', '2026-05-01')
            ->assertJsonPath('data.comparaciones.ventas_netas_comerciales_mes.hasta', '2026-05-05');
    }

    public function test_el_31_se_compara_con_un_mes_de_30_dias_completo(): void
    {
        [$usuario] = $this->escenario(['reportes.ver'], '2026-07-31T18:00:00Z');

        $this->actingAs($usuario)->getJson('/api/v1/inicio/resumen')->assertOk()
            ->assertJsonPath('data.comparaciones.ventas_netas_comerciales_mes.desde', '2026-06-01')
            ->assertJsonPath('data.comparaciones.ventas_netas_comerciales_mes.hasta', '2026-06-30');
    }

    public function test_con_base_cero_la_variacion_es_nula(): void
    {
        [$usuario, $sucursal] = $this->escenario(['reportes.ver'], '2026-06-16T18:00:00Z');
        $this->venta($sucursal, '80.00', '2026-06-16 17:00:00');
        Gasto::factory()->create(['sucursal_id' => $sucursal->id, 'monto' => '30.00', 'fecha' => '2026-06-16 17:00:00']);

        $this->actingAs($usuario)->getJson('/api/v1/inicio/resumen')->assertOk()
            ->assertJsonPath('data.comparaciones.ventas_hoy.anterior', '0.00')
            ->assertJsonPath('data.comparaciones.ventas_hoy.variacion_porcentaje', null)
            ->assertJsonPath('data.comparaciones.gastos_hoy.anterior', '0.00')
            ->assertJsonPath('data.comparaciones.gastos_hoy.variacion_porcentaje', null)
            ->assertJsonPath('data.comparaciones.tickets_hoy.anterior', 0)
            ->assertJsonPath('data.comparaciones.tickets_hoy.variacion_porcentaje', null);
    }

    public function test_la_comparacion_no_mezcla_otro_tenant(): void
    {
        [$usuario, $sucursal] = $this->escenario(['reportes.ver'], '2026-06-16T18:00:00Z');
        $this->venta($sucursal, '50.00', '2026-06-16 17:00:00');
        $this->venta($sucursal, '40.00', '2026-06-09 17:00:00');
        Venta::factory()->create(['total' => '900.00', 'fecha' => '2026-06-09 17:00:00']);

        $this->actingAs($usuario)->getJson('/api/v1/inicio/resumen')->assertOk()
            ->assertJsonPath('data.comparaciones.ventas_hoy.anterior', '40.00')
            ->assertJsonPath('data.comparaciones.ventas_hoy.variacion_porcentaje', '25.00');
    }

    public function test_la_serie_de_7_dias_trae_siete_puntos_con_ceros(): void
    {
        [$usuario, $sucursal] = $this->escenario(['reportes.ver'], '2026-06-16T18:00:00Z');
        $this->venta($sucursal, '25.00', '2026-06-12 17:00:00');
        Venta::factory()->create(['total' => '900.00', 'fecha' => '2026-06-12 17:00:00']);

        $respuesta = $this->actingAs($usuario)->getJson('/api/v1/inicio/serie?periodo=7d')->assertOk()
            ->assertJsonPath('data.periodo', '7d')
            ->assertJsonPath('data.agrupacion', 'dia')
            ->assertJsonPath('data.desde', '2026-06-10')
            ->assertJsonPath('data.hasta', '2026-06-16')
            ->assertJsonCount(7, 'data.puntos');

        $this->assertSame(
            ['0.00', '0.00', '25.00', '0.00', '0.00', '0.00', '0.00'],
            array_column($respuesta->json('data.puntos'), 'vendido'),
        );
        $this->assertSame('2026-06-12', $respuesta->json('data.puntos.2.fecha'));
    }

    public function test_la_serie_de_30_dias_trae_treinta_puntos(): void
    {
        [$usuario] = $this->escenario(['reportes.ver'], '2026-06-16T18:00:00Z');

        $this->actingAs($usuario)->getJson('/api/v1/inicio/serie?periodo=30d')->assertOk()
            ->assertJsonPath('data.desde', '2026-05-18')
            ->assertJsonPath('data.hasta', '2026-06-16')
            ->assertJsonCount(30, 'data.puntos');
    }

    public function test_la_serie_de_12_meses_suma_por_mes(): void
    {
        [$usuario, $sucursal] = $this->escenario(['reportes.ver'], '2026-06-16T18:00:00Z');
        $this->venta($sucursal, '10.00', '2025-07-01 17:00:00');
        $this->venta($sucursal, '15.50', '2025-07-31 17:00:00');
        $this->venta($sucursal, '20.00', '2026-06-16 17:00:00');
        $this->venta($sucursal, '99.00', '2025-06-30 17:00:00');

        $respuesta = $this->actingAs($usuario)->getJson('/api/v1/inicio/serie?periodo=12m')->assertOk()
            ->assertJsonPath('data.agrupacion', 'mes')
            ->assertJsonPath('data.desde', '2025-07-01')
            ->assertJsonPath('data.hasta', '2026-06-16')
            ->assertJsonCount(12, 'data.puntos')
            ->assertJsonPath('data.puntos.0.fecha', '2025-07')
            ->assertJsonPath('data.puntos.0.vendido', '25.50')
            ->assertJsonPath('data.puntos.1.vendido', '0.00')
            ->assertJsonPath('data.puntos.11.fecha', '2026-06')
            ->assertJsonPath('data.puntos.11.vendido', '20.00');

        $this->assertSame('25.50', $respuesta->json('data.puntos.0.ventas_netas_comerciales'));
    }

    public function test_la_serie_exige_permiso_y_un_periodo_valido(): void
    {
        [$sinPermiso] = $this->escenario([], '2026-06-16T18:00:00Z');
        $this->actingAs($sinPermiso)->getJson('/api/v1/inicio/serie?periodo=7d')->assertForbidden();

        [$usuario] = $this->escenario(['reportes.ver'], '2026-06-16T18:00:00Z');
        $this->actingAs($usuario)->getJson('/api/v1/inicio/serie?periodo=90d')
            ->assertUnprocessable()->assertJsonValidationErrors('periodo');
        $this->actingAs($usuario)->getJson('/api/v1/inicio/serie')
            ->assertUnprocessable()->assertJsonValidationErrors('periodo');
    }

    /**
     * @param  list<string>  $permisos
     * @return array{Usuario, Sucursal}
     */
    private function escenario(array $permisos, string $ahora): array
    {
        $tenant = Tenant::factory()->create();
        $sucursal = Sucursal::factory()->create(['tenant_id' => $tenant->id]);
        $usuario = Usuario::factory()->create(['tenant_id' => $tenant->id, 'sucursal_id' => $sucursal->id]);
        $this->darPermisosA($usuario, $permisos);
        $this->instance(CalendarioMetricas::class, new CalendarioMetricas(new MockClock($ahora)));

        return [$usuario, $sucursal];
    }

    private function venta(Sucursal $sucursal, string $total, string $fechaUtc): void
    {
        Venta::factory()->create([
            'tenant_id' => $sucursal->getAttribute('tenant_id'),
            'sucursal_id' => $sucursal->id,
            'total' => $total,
            'fecha' => $fechaUtc,
        ]);
    }
}
