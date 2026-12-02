<?php

namespace Tests\Feature\Tpv;

use App\Modules\Crm\Models\Cliente;
use App\Modules\Nucleo\Models\MetodoPago;
use App\Modules\Nucleo\Models\Permiso;
use App\Modules\Nucleo\Models\Rol;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Tenant;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Services\TenantContext;
use App\Modules\Tpv\Models\Venta;
use App\Modules\Tpv\Models\VentaPago;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FiltrosVentasTest extends TestCase
{
    use RefreshDatabase;

    private function contexto(): array
    {
        $tenant = Tenant::factory()->create();
        app(TenantContext::class)->set($tenant);
        $sucursal = Sucursal::factory()->create(['tenant_id' => $tenant->id, 'nombre' => 'Centro']);
        $usuario = Usuario::factory()->create(['tenant_id' => $tenant->id, 'sucursal_id' => $sucursal->id]);
        $rol = Rol::factory()->create(['tenant_id' => $tenant->id]);
        foreach (['clientes.ver' => 'clientes', 'ventas.ver' => 'ventas', 'sucursales.todas' => 'sucursales'] as $nombre => $modulo) {
            $rol->permisos()->attach(Permiso::firstOrCreate(['nombre' => $nombre], ['modulo' => $modulo, 'accion' => 'ver'])->id);
        }
        $usuario->roles()->attach($rol->id);
        $this->actingAs($usuario);

        return ['tenant' => $tenant, 'sucursal' => $sucursal, 'usuario' => $usuario];
    }

    private function cliente(int $tenantId, array $atributos = []): Cliente
    {
        return Cliente::factory()->create(['tenant_id' => $tenantId, ...$atributos]);
    }

    private function venta(int $tenantId, int $sucursalId, array $atributos = []): Venta
    {
        return Venta::factory()->create([
            'tenant_id' => $tenantId,
            'sucursal_id' => $sucursalId,
            ...$atributos,
        ]);
    }

    public function test_ventas_filtra_q_estado_fechas_total_metodo_y_conserva_historicos(): void
    {
        $ctx = $this->contexto();
        $metodoA = MetodoPago::factory()->create(['tenant_id' => $ctx['tenant']->id, 'nombre' => 'Efectivo']);
        $metodoB = MetodoPago::factory()->create(['tenant_id' => $ctx['tenant']->id, 'nombre' => 'Tarjeta']);
        $cliente = $this->cliente($ctx['tenant']->id, ['nombre' => 'Cliente Venta H6C1']);
        $completada = $this->venta($ctx['tenant']->id, $ctx['sucursal']->id, [
            'cliente_id' => $cliente->id,
            'folio' => 'VENTA-H6C1',
            'total' => 150,
            'estado' => 'completada',
        ]);
        $anulada = $this->venta($ctx['tenant']->id, $ctx['sucursal']->id, [
            'cliente_id' => $cliente->id,
            'folio' => 'ANULADA-H6C1',
            'total' => 250,
            'estado' => 'anulada',
        ]);
        VentaPago::factory()->create(['venta_id' => $completada->id, 'metodo_pago_id' => $metodoA->id]);
        VentaPago::factory()->create(['venta_id' => $anulada->id, 'metodo_pago_id' => $metodoB->id]);
        $completada->forceFill(['fecha' => '2026-03-10 10:00:00'])->save();
        $anulada->forceFill(['fecha' => '2026-04-10 10:00:00'])->save();

        $this->getJson('/api/v1/ventas?q=VENTA-H6C1')
            ->assertOk()
            ->assertJsonPath('data.0.id', $completada->ulid)
            ->assertJsonPath('meta.filtros_aplicados.q', 'VENTA-H6C1');

        $this->getJson('/api/v1/ventas?q=Cliente Venta H6C1')
            ->assertOk()
            ->assertJsonCount(2, 'data');

        $this->getJson('/api/v1/ventas?filtro_estado=anulada')
            ->assertOk()
            ->assertJsonPath('data.0.id', $anulada->ulid);

        $this->getJson('/api/v1/ventas?filtro_fecha_desde=2026-03-01&filtro_fecha_hasta=2026-03-31&filtro_total_min=100&filtro_total_max=200')
            ->assertOk()
            ->assertJsonPath('data.0.id', $completada->ulid);

        $this->getJson('/api/v1/ventas?filtro_metodo_pago_id='.$metodoB->id)
            ->assertOk()
            ->assertJsonPath('data.0.id', $anulada->ulid)
            ->assertJsonPath('meta.filtros_aplicados.metodo_pago_id', (string) $metodoB->id);

        $this->getJson('/api/v1/ventas?filtro_folio=VENTA-H6C1')
            ->assertOk()
            ->assertJsonPath('data.0.id', $completada->ulid);
        $this->getJson('/api/v1/ventas?filtro_cliente=Cliente Venta H6C1')
            ->assertOk()
            ->assertJsonCount(2, 'data');
    }

    public function test_ventas_filtra_por_sucursal_con_permiso_y_metodo_ajeno_no_devuelve(): void
    {
        $ctx = $this->contexto();
        $otra = Sucursal::factory()->create(['tenant_id' => $ctx['tenant']->id, 'nombre' => 'Norte']);
        $ventaCentro = $this->venta($ctx['tenant']->id, $ctx['sucursal']->id);
        $ventaNorte = $this->venta($ctx['tenant']->id, $otra->id);

        $this->getJson('/api/v1/ventas?filtro_sucursal_id='.$otra->id)
            ->assertOk()
            ->assertJsonPath('data.0.id', $ventaNorte->ulid)
            ->assertJsonMissingPath('data.1');

        $otroTenant = Tenant::factory()->create();
        $metodoAjeno = MetodoPago::factory()->create(['tenant_id' => $otroTenant->id]);
        $respuesta = $this->getJson('/api/v1/ventas?filtro_metodo_pago_id='.$metodoAjeno->id)->assertOk();
        $this->assertSame(0, $respuesta->json('meta.total'));
    }
}
