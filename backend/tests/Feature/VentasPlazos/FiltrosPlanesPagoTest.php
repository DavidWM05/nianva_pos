<?php

namespace Tests\Feature\VentasPlazos;

use App\Modules\Crm\Models\Cliente;
use App\Modules\Nucleo\Models\Permiso;
use App\Modules\Nucleo\Models\Rol;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Tenant;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Services\TenantContext;
use App\Modules\VentasPlazos\Models\PlanPagoCliente;
use App\Modules\VentasPlazos\Models\PlanPagoClienteCuota;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FiltrosPlanesPagoTest extends TestCase
{
    use RefreshDatabase;

    private function contexto(): array
    {
        $tenant = Tenant::factory()->create();
        app(TenantContext::class)->set($tenant);
        $sucursal = Sucursal::factory()->create(['tenant_id' => $tenant->id]);
        $usuario = Usuario::factory()->create(['tenant_id' => $tenant->id, 'sucursal_id' => $sucursal->id]);
        $rol = Rol::factory()->create(['tenant_id' => $tenant->id]);
        $permiso = Permiso::firstOrCreate(['nombre' => 'ventas_plazos.ver'], ['modulo' => 'ventas_plazos', 'accion' => 'ver']);
        $rol->permisos()->attach($permiso->id);
        $usuario->roles()->attach($rol->id);
        $this->actingAs($usuario);

        return ['tenant' => $tenant, 'sucursal' => $sucursal, 'usuario' => $usuario];
    }

    private function plan(array $ctx, Cliente $cliente, array $atributos = []): PlanPagoCliente
    {
        return PlanPagoCliente::factory()->create([
            'tenant_id' => $ctx['tenant']->id,
            'cliente_id' => $cliente->id,
            ...$atributos,
        ]);
    }

    public function test_planes_filtra_q_cliente_saldo_cuotas_vencidas_y_fecha(): void
    {
        $ctx = $this->contexto();
        $token = 'PLAN-H6C3';
        $cliente = Cliente::factory()->create(['tenant_id' => $ctx['tenant']->id, 'nombre' => 'Cliente '.$token]);
        $clienteB = Cliente::factory()->create(['tenant_id' => $ctx['tenant']->id, 'nombre' => 'Otro cliente']);
        $conSaldo = $this->plan($ctx, $cliente, [
            'concepto' => 'Plan '.$token, 'monto_total' => 500, 'saldo_pendiente' => 300,
            'fecha_inicio' => '2026-01-10', 'periodicidad' => 'mensual',
        ]);
        $vencido = $this->plan($ctx, $cliente, [
            'concepto' => 'Plan vencido', 'monto_total' => 300, 'saldo_pendiente' => 0,
            'fecha_inicio' => '2026-02-10', 'periodicidad' => 'quincenal',
        ]);
        PlanPagoClienteCuota::factory()->create([
            'plan_pago_cliente_id' => $vencido->id, 'estado' => 'pendiente',
            'fecha_vencimiento' => now()->subDays(2)->toDateString(),
        ]);
        $sinSaldo = $this->plan($ctx, $clienteB, [
            'concepto' => 'Plan sin saldo', 'monto_total' => 100, 'saldo_pendiente' => 0,
            'fecha_inicio' => '2026-03-10',
        ]);

        $this->getJson('/api/v1/planes-pago-cliente?q='.$token)
            ->assertOk()
            ->assertJsonCount(2, 'data');
        $this->getJson('/api/v1/planes-pago-cliente?filtro_cliente_id='.$cliente->ulid)
            ->assertOk()
            ->assertJsonCount(2, 'data');
        $this->getJson('/api/v1/planes-pago-cliente?filtro_con_saldo=1')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $conSaldo->ulid);
        $this->getJson('/api/v1/planes-pago-cliente?filtro_cuotas_vencidas=1')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $vencido->ulid);
        $this->getJson('/api/v1/planes-pago-cliente?filtro_fecha_inicio_desde=2026-02-01&filtro_fecha_inicio_hasta=2026-02-28')
            ->assertOk()
            ->assertJsonPath('data.0.id', $vencido->ulid);
        $this->getJson('/api/v1/planes-pago-cliente?filtro_cliente='.'Cliente '.$token)
            ->assertOk()
            ->assertJsonCount(2, 'data');
        $this->getJson('/api/v1/planes-pago-cliente?sort_field=saldo_pendiente&sort_order=desc')
            ->assertOk()
            ->assertJsonPath('data.0.id', $conSaldo->ulid);
        $this->getJson('/api/v1/planes-pago-cliente?filtro_cliente_id='.$sinSaldo->cliente->ulid)
            ->assertOk()
            ->assertJsonCount(1, 'data');
    }
}
