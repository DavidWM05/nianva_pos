<?php

namespace Tests\Feature\Apartados;

use App\Modules\Apartados\Models\Apartado;
use App\Modules\Crm\Models\Cliente;
use App\Modules\Nucleo\Models\Permiso;
use App\Modules\Nucleo\Models\Rol;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Tenant;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Services\TenantContext;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FiltrosApartadosTest extends TestCase
{
    use RefreshDatabase;

    private function contexto(): array
    {
        $tenant = Tenant::factory()->create();
        app(TenantContext::class)->set($tenant);
        $sucursal = Sucursal::factory()->create(['tenant_id' => $tenant->id, 'nombre' => 'Centro']);
        $usuario = Usuario::factory()->create(['tenant_id' => $tenant->id, 'sucursal_id' => $sucursal->id]);
        $rol = Rol::factory()->create(['tenant_id' => $tenant->id]);
        $permiso = Permiso::firstOrCreate(['nombre' => 'apartados.ver'], ['modulo' => 'apartados', 'accion' => 'ver']);
        $rol->permisos()->attach($permiso->id);
        $usuario->roles()->attach($rol->id);
        $this->actingAs($usuario);

        return ['tenant' => $tenant, 'sucursal' => $sucursal, 'usuario' => $usuario];
    }

    private function cliente(int $tenantId, array $atributos = []): Cliente
    {
        return Cliente::factory()->create(['tenant_id' => $tenantId, ...$atributos]);
    }

    private function apartado(int $tenantId, int $sucursalId, int $usuarioId, int $clienteId, array $atributos = []): Apartado
    {
        $fechaCreacion = $atributos['fecha_creacion'] ?? null;
        unset($atributos['fecha_creacion']);

        $apartado = Apartado::factory()->create([
            'tenant_id' => $tenantId,
            'sucursal_id' => $sucursalId,
            'usuario_id' => $usuarioId,
            'cliente_id' => $clienteId,
            ...$atributos,
        ]);

        if ($fechaCreacion !== null) {
            $apartado->forceFill(['fecha_creacion' => $fechaCreacion])->save();
        }

        return $apartado;
    }

    public function test_apartados_filtra_q_estado_alcances_fecha_y_conserva_historicos(): void
    {
        $ctx = $this->contexto();
        $token = 'AP-H6C1';
        $cliente = $this->cliente($ctx['tenant']->id, ['nombre' => 'Cliente '.$token]);
        $clienteB = $this->cliente($ctx['tenant']->id, ['nombre' => 'Otro cliente']);

        $vencido = $this->apartado($ctx['tenant']->id, $ctx['sucursal']->id, $ctx['usuario']->id, $cliente->id, [
            'folio' => 'AP-'.$token,
            'estado' => 'activo',
            'total' => 100,
            'total_abonado' => 20,
            'fecha_vencimiento' => now()->subDays(2)->toDateString(),
            'fecha_creacion' => '2026-01-10 10:00:00',
        ]);
        $proximo = $this->apartado($ctx['tenant']->id, $ctx['sucursal']->id, $ctx['usuario']->id, $cliente->id, [
            'folio' => 'AP-PROXIMO',
            'estado' => 'activo',
            'total' => 200,
            'total_abonado' => 50,
            'fecha_vencimiento' => now()->addDays(3)->toDateString(),
            'fecha_creacion' => '2026-02-10 10:00:00',
        ]);
        $sinSaldo = $this->apartado($ctx['tenant']->id, $ctx['sucursal']->id, $ctx['usuario']->id, $clienteB->id, [
            'folio' => 'AP-SIN-SALDO',
            'estado' => 'activo',
            'total' => 100,
            'total_abonado' => 100,
            'fecha_vencimiento' => now()->addDays(20)->toDateString(),
            'fecha_creacion' => '2026-03-10 10:00:00',
        ]);
        $completado = $this->apartado($ctx['tenant']->id, $ctx['sucursal']->id, $ctx['usuario']->id, $clienteB->id, [
            'folio' => 'AP-COMPLETADO',
            'estado' => 'completado',
            'total' => 100,
            'total_abonado' => 100,
            'fecha_vencimiento' => now()->subDays(5)->toDateString(),
            'fecha_creacion' => '2026-04-10 10:00:00',
        ]);
        $cancelado = $this->apartado($ctx['tenant']->id, $ctx['sucursal']->id, $ctx['usuario']->id, $clienteB->id, [
            'folio' => 'AP-CANCELADO',
            'estado' => 'cancelado',
            'total' => 100,
            'total_abonado' => 0,
            'fecha_vencimiento' => now()->subDays(10)->toDateString(),
            'fecha_creacion' => '2026-05-10 10:00:00',
        ]);

        $this->getJson('/api/v1/apartados')
            ->assertOk()
            ->assertJsonCount(5, 'data')
            ->assertJsonPath('data.0.id', $cancelado->ulid)
            ->assertJsonPath('meta.filtros_aplicados.q', null);

        $this->getJson('/api/v1/apartados?q=AP-'.$token)
            ->assertOk()
            ->assertJsonPath('data.0.id', $vencido->ulid)
            ->assertJsonPath('meta.filtros_aplicados.q', 'AP-'.$token);

        $this->getJson('/api/v1/apartados?q=Cliente '.$token)
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.id', $proximo->ulid);

        $this->getJson('/api/v1/apartados?filtro_estado=activo')
            ->assertOk()
            ->assertJsonCount(3, 'data');
        $this->getJson('/api/v1/apartados?filtro_estado=completado')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $completado->ulid);

        $this->getJson('/api/v1/apartados?filtro_vencidos=1')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $vencido->ulid);
        $this->getJson('/api/v1/apartados?filtro_por_vencer=1')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $proximo->ulid);
        $this->getJson('/api/v1/apartados?filtro_con_saldo=1')
            ->assertOk()
            ->assertJsonCount(3, 'data');

        $this->getJson('/api/v1/apartados?filtro_fecha_creacion_desde=2026-02-01&filtro_fecha_creacion_hasta=2026-02-28')
            ->assertOk()
            ->assertJsonPath('data.0.id', $proximo->ulid)
            ->assertJsonPath('meta.filtros_aplicados.fecha_creacion_desde', '2026-02-01');

        $this->getJson('/api/v1/apartados?filtro_cliente=Cliente '.$token)
            ->assertOk()
            ->assertJsonCount(2, 'data');
        $this->getJson('/api/v1/apartados?sort_field=total&sort_order=desc')
            ->assertOk()
            ->assertJsonPath('data.0.id', $proximo->ulid);

        $this->getJson('/api/v1/apartados?filtro_estado=')
            ->assertOk()
            ->assertJsonCount(5, 'data');

        $this->getJson('/api/v1/apartados?filtro_con_saldo=1')
            ->assertOk()
            ->assertJsonMissing(['id' => $sinSaldo->ulid]);
    }

    public function test_apartados_no_mezcla_clientes_de_otro_tenant(): void
    {
        $ctx = $this->contexto();
        $otroTenant = Tenant::factory()->create();
        $otraSucursal = Sucursal::factory()->create(['tenant_id' => $otroTenant->id]);
        $otroCliente = $this->cliente($otroTenant->id, ['nombre' => 'Cliente ajeno H6C1']);
        $this->apartado($otroTenant->id, $otraSucursal->id, $ctx['usuario']->id, $otroCliente->id, [
            'folio' => 'AP-AJENO',
            'estado' => 'activo',
        ]);

        $this->getJson('/api/v1/apartados?q=Cliente ajeno H6C1')
            ->assertOk()
            ->assertJsonCount(0, 'data');
    }
}
