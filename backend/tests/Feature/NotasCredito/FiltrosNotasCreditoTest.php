<?php

namespace Tests\Feature\NotasCredito;

use App\Modules\Crm\Models\Cliente;
use App\Modules\Devoluciones\Models\Devolucion;
use App\Modules\NotasCredito\Models\NotaCredito;
use App\Modules\Nucleo\Models\Permiso;
use App\Modules\Nucleo\Models\Rol;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Tenant;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Services\TenantContext;
use App\Modules\Tpv\Models\Venta;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FiltrosNotasCreditoTest extends TestCase
{
    use RefreshDatabase;

    private function contexto(): array
    {
        $tenant = Tenant::factory()->create();
        app(TenantContext::class)->set($tenant);
        $sucursal = Sucursal::factory()->create(['tenant_id' => $tenant->id, 'nombre' => 'Centro']);
        $usuario = Usuario::factory()->create(['tenant_id' => $tenant->id, 'sucursal_id' => $sucursal->id]);
        $rol = Rol::factory()->create(['tenant_id' => $tenant->id]);
        $permiso = Permiso::firstOrCreate(['nombre' => 'notas_credito.ver'], ['modulo' => 'notas_credito', 'accion' => 'ver']);
        $rol->permisos()->attach($permiso->id);
        $usuario->roles()->attach($rol->id);
        $this->actingAs($usuario);

        return ['tenant' => $tenant, 'sucursal' => $sucursal, 'usuario' => $usuario];
    }

    private function cliente(int $tenantId, array $atributos = []): Cliente
    {
        return Cliente::factory()->create(['tenant_id' => $tenantId, ...$atributos]);
    }

    private function nota(int $tenantId, int $sucursalId, int $usuarioId, int $clienteId, array $atributos = []): NotaCredito
    {
        $folio = $atributos['folio'] ?? null;
        unset($atributos['folio']);

        $venta = Venta::factory()->create([
            'tenant_id' => $tenantId,
            'sucursal_id' => $sucursalId,
            'usuario_id' => $usuarioId,
            'cliente_id' => $clienteId,
        ]);
        $devolucion = Devolucion::factory()->create([
            'tenant_id' => $tenantId,
            'sucursal_id' => $sucursalId,
            'usuario_id' => $usuarioId,
            'venta_id' => $venta->id,
            'folio' => $folio,
        ]);

        return NotaCredito::factory()->create([
            'tenant_id' => $tenantId,
            'cliente_id' => $clienteId,
            'devolucion_id' => $devolucion->id,
            ...$atributos,
        ]);
    }

    public function test_notas_credito_filtra_q_estado_alcances_y_conserva_historicos(): void
    {
        $ctx = $this->contexto();
        $token = 'NC-H6C2';
        $cliente = $this->cliente($ctx['tenant']->id, ['nombre' => 'Cliente '.$token]);
        $clienteB = $this->cliente($ctx['tenant']->id, ['nombre' => 'Otro cliente']);

        $activa = $this->nota($ctx['tenant']->id, $ctx['sucursal']->id, $ctx['usuario']->id, $cliente->id, [
            'folio' => 'DEV-'.$token,
            'monto_original' => 200,
            'saldo_disponible' => 200,
            'estado' => 'activa',
            'fecha_expiracion' => now()->addYear()->toDateString(),
        ]);
        $parcial = $this->nota($ctx['tenant']->id, $ctx['sucursal']->id, $ctx['usuario']->id, $cliente->id, [
            'folio' => 'DEV-PARCIAL',
            'monto_original' => 100,
            'saldo_disponible' => 50,
            'estado' => 'usada_parcial',
            'fecha_expiracion' => now()->subDays(2)->toDateString(),
        ]);
        $total = $this->nota($ctx['tenant']->id, $ctx['sucursal']->id, $ctx['usuario']->id, $clienteB->id, [
            'monto_original' => 100,
            'saldo_disponible' => 0,
            'estado' => 'usada_total',
            'fecha_expiracion' => now()->addYear()->toDateString(),
        ]);
        $expirada = $this->nota($ctx['tenant']->id, $ctx['sucursal']->id, $ctx['usuario']->id, $clienteB->id, [
            'monto_original' => 100,
            'saldo_disponible' => 100,
            'estado' => 'expirada',
            'fecha_expiracion' => now()->subDays(2)->toDateString(),
        ]);
        $cancelada = $this->nota($ctx['tenant']->id, $ctx['sucursal']->id, $ctx['usuario']->id, $clienteB->id, [
            'monto_original' => 100,
            'saldo_disponible' => 100,
            'estado' => 'cancelada',
            'fecha_expiracion' => now()->addYear()->toDateString(),
        ]);

        $this->getJson('/api/v1/notas-credito')
            ->assertOk()
            ->assertJsonCount(5, 'data')
            ->assertJsonPath('data.0.id', $cancelada->ulid);

        $this->getJson('/api/v1/notas-credito?q=DEV-'.$token)
            ->assertOk()
            ->assertJsonPath('data.0.id', $activa->ulid)
            ->assertJsonPath('meta.filtros_aplicados.q', 'DEV-'.$token);

        $this->getJson('/api/v1/notas-credito?q=Cliente '.$token)
            ->assertOk()
            ->assertJsonCount(2, 'data');

        $this->getJson('/api/v1/notas-credito?filtro_estado=activa')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $activa->ulid);

        $this->getJson('/api/v1/notas-credito?filtro_con_saldo=1')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonMissing(['id' => $expirada->ulid])
            ->assertJsonMissing(['id' => $cancelada->ulid]);

        $this->getJson('/api/v1/notas-credito?filtro_vencidas=1')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonMissing(['id' => $activa->ulid]);

        $this->getJson('/api/v1/notas-credito?filtro_cliente_id='.$cliente->ulid)
            ->assertOk()
            ->assertJsonCount(2, 'data');

        $this->getJson('/api/v1/notas-credito?sort_field=saldo_disponible&sort_order=desc')
            ->assertOk()
            ->assertJsonPath('data.0.id', $activa->ulid);
    }

    public function test_notas_credito_cliente_ajeno_no_devuelve_filas(): void
    {
        $this->contexto();
        $otroTenant = Tenant::factory()->create();
        $clienteAjeno = $this->cliente($otroTenant->id, ['nombre' => 'Cliente ajeno nota']);

        $this->getJson('/api/v1/notas-credito?filtro_cliente_id='.$clienteAjeno->ulid)
            ->assertOk()
            ->assertJsonCount(0, 'data');
    }
}
