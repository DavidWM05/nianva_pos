<?php

namespace Tests\Feature\CuentasCobrar;

use App\Modules\Crm\Models\Cliente;
use App\Modules\CuentasCobrar\Models\CuentaCobrar;
use App\Modules\Nucleo\Models\Permiso;
use App\Modules\Nucleo\Models\Rol;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Tenant;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Services\TenantContext;
use App\Modules\Tpv\Models\Venta;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FiltrosCuentasCobrarTest extends TestCase
{
    use RefreshDatabase;

    private function contexto(): array
    {
        $tenant = Tenant::factory()->create();
        app(TenantContext::class)->set($tenant);
        $sucursal = Sucursal::factory()->create(['tenant_id' => $tenant->id, 'nombre' => 'Centro']);
        $usuario = Usuario::factory()->create(['tenant_id' => $tenant->id, 'sucursal_id' => $sucursal->id]);
        $rol = Rol::factory()->create(['tenant_id' => $tenant->id]);
        $permiso = Permiso::firstOrCreate(['nombre' => 'cuentas_cobrar.ver'], ['modulo' => 'cuentas_cobrar', 'accion' => 'ver']);
        $rol->permisos()->attach($permiso->id);
        $usuario->roles()->attach($rol->id);
        $this->actingAs($usuario);

        return ['tenant' => $tenant, 'sucursal' => $sucursal, 'usuario' => $usuario];
    }

    private function cliente(int $tenantId, array $atributos = []): Cliente
    {
        return Cliente::factory()->create(['tenant_id' => $tenantId, ...$atributos]);
    }

    private function cuenta(
        int $tenantId,
        int $sucursalId,
        int $usuarioId,
        int $clienteId,
        array $atributos = [],
    ): CuentaCobrar {
        $folio = $atributos['folio'] ?? null;
        unset($atributos['folio']);

        $venta = Venta::factory()->create([
            'tenant_id' => $tenantId,
            'sucursal_id' => $sucursalId,
            'usuario_id' => $usuarioId,
            'cliente_id' => $clienteId,
            'folio' => $folio,
        ]);

        return CuentaCobrar::factory()->create([
            'tenant_id' => $tenantId,
            'venta_id' => $venta->id,
            'cliente_id' => $clienteId,
            ...$atributos,
        ]);
    }

    public function test_cuentas_cobrar_filtra_q_estado_vencidas_fechas_saldo_y_conserva_historicos(): void
    {
        $ctx = $this->contexto();
        $token = 'CXC-H6C1';
        $cliente = $this->cliente($ctx['tenant']->id, ['nombre' => 'Cliente '.$token]);
        $otroCliente = $this->cliente($ctx['tenant']->id, ['nombre' => 'Otro cliente']);

        $vencida = $this->cuenta($ctx['tenant']->id, $ctx['sucursal']->id, $ctx['usuario']->id, $cliente->id, [
            'folio' => 'V-'.$token,
            'estado' => 'pendiente',
            'monto_total' => 500,
            'saldo_pendiente' => 500,
            'fecha_vencimiento' => now()->subDays(2)->toDateString(),
        ]);
        $proxima = $this->cuenta($ctx['tenant']->id, $ctx['sucursal']->id, $ctx['usuario']->id, $cliente->id, [
            'folio' => 'V-PROXIMA',
            'estado' => 'pendiente',
            'monto_total' => 300,
            'saldo_pendiente' => 100,
            'fecha_vencimiento' => now()->addDays(3)->toDateString(),
        ]);
        $pagada = $this->cuenta($ctx['tenant']->id, $ctx['sucursal']->id, $ctx['usuario']->id, $otroCliente->id, [
            'folio' => 'V-PAGADA',
            'estado' => 'pagada',
            'monto_total' => 200,
            'saldo_pendiente' => 0,
            'fecha_vencimiento' => now()->subDays(1)->toDateString(),
        ]);
        $anulada = $this->cuenta($ctx['tenant']->id, $ctx['sucursal']->id, $ctx['usuario']->id, $otroCliente->id, [
            'folio' => 'V-ANULADA',
            'estado' => 'anulada',
            'monto_total' => 100,
            'saldo_pendiente' => 0,
            'fecha_vencimiento' => now()->addDays(10)->toDateString(),
        ]);

        $this->getJson('/api/v1/cuentas-cobrar')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonMissing(['id' => $pagada->ulid])
            ->assertJsonMissing(['id' => $anulada->ulid])
            ->assertJsonPath('meta.filtros_aplicados.estado', 'pendiente');

        $this->getJson('/api/v1/cuentas-cobrar?filtro_estado=')
            ->assertOk()
            ->assertJsonCount(4, 'data');

        $this->getJson('/api/v1/cuentas-cobrar?q=V-'.$token)
            ->assertOk()
            ->assertJsonPath('data.0.id', $vencida->ulid)
            ->assertJsonPath('meta.filtros_aplicados.q', 'V-'.$token);

        $this->getJson('/api/v1/cuentas-cobrar?q=Cliente '.$token)
            ->assertOk()
            ->assertJsonCount(2, 'data');

        $this->getJson('/api/v1/cuentas-cobrar?filtro_estado=pagada')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $pagada->ulid);

        $this->getJson('/api/v1/cuentas-cobrar?vencidas=1')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $vencida->ulid)
            ->assertJsonPath('meta.filtros_aplicados.vencidas', true);

        $this->getJson('/api/v1/cuentas-cobrar?filtro_fecha_vencimiento_desde='.now()->addDays(1)->toDateString().'&filtro_fecha_vencimiento_hasta='.now()->addDays(7)->toDateString())
            ->assertOk()
            ->assertJsonPath('data.0.id', $proxima->ulid)
            ->assertJsonPath('meta.filtros_aplicados.fecha_vencimiento_desde', now()->addDays(1)->toDateString());

        $this->getJson('/api/v1/cuentas-cobrar?filtro_saldo_pendiente_min=200')
            ->assertOk()
            ->assertJsonPath('data.0.id', $vencida->ulid);

        $this->getJson('/api/v1/cuentas-cobrar?filtro_cliente_id='.$cliente->ulid)
            ->assertOk()
            ->assertJsonCount(2, 'data');
        $this->getJson('/api/v1/cuentas-cobrar?filtro_cliente=Cliente '.$token)
            ->assertOk()
            ->assertJsonCount(2, 'data');

        $this->getJson('/api/v1/cuentas-cobrar?sort_field=saldo_pendiente&sort_order=desc')
            ->assertOk()
            ->assertJsonPath('data.0.id', $vencida->ulid);
    }

    public function test_cuentas_cobrar_cliente_ajeno_y_ulid_invalido_no_devuelven_filas(): void
    {
        $this->contexto();
        $otroTenant = Tenant::factory()->create();
        $otroCliente = $this->cliente($otroTenant->id, ['nombre' => 'Cliente ajeno CxC']);

        $this->getJson('/api/v1/cuentas-cobrar?filtro_cliente_id='.$otroCliente->ulid)
            ->assertOk()
            ->assertJsonCount(0, 'data');

        $this->getJson('/api/v1/cuentas-cobrar?filtro_cliente_id=no-es-un-ulid')
            ->assertOk()
            ->assertJsonCount(0, 'data');
    }
}
