<?php

namespace Tests\Feature\Cotizaciones;

use App\Modules\Cotizaciones\Models\Cotizacion;
use App\Modules\Crm\Models\Cliente;
use App\Modules\Nucleo\Models\Permiso;
use App\Modules\Nucleo\Models\Rol;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Tenant;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Services\TenantContext;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FiltrosCotizacionesTest extends TestCase
{
    use RefreshDatabase;

    private function contexto(): array
    {
        $tenant = Tenant::factory()->create();
        app(TenantContext::class)->set($tenant);
        $sucursal = Sucursal::factory()->create(['tenant_id' => $tenant->id, 'nombre' => 'Centro']);
        $usuario = Usuario::factory()->create(['tenant_id' => $tenant->id, 'sucursal_id' => $sucursal->id]);
        $rol = Rol::factory()->create(['tenant_id' => $tenant->id]);
        $permiso = Permiso::firstOrCreate(['nombre' => 'cotizaciones.ver'], ['modulo' => 'cotizaciones', 'accion' => 'ver']);
        $rol->permisos()->attach($permiso->id);
        $usuario->roles()->attach($rol->id);
        $this->actingAs($usuario);

        return ['tenant' => $tenant, 'sucursal' => $sucursal, 'usuario' => $usuario];
    }

    private function cliente(int $tenantId, array $atributos = []): Cliente
    {
        return Cliente::factory()->create(['tenant_id' => $tenantId, ...$atributos]);
    }

    private function cotizacion(
        int $tenantId,
        int $sucursalId,
        int $usuarioId,
        int $clienteId,
        array $atributos = [],
    ): Cotizacion {
        $createdAt = $atributos['created_at'] ?? null;
        unset($atributos['created_at']);

        $cotizacion = Cotizacion::factory()->create([
            'tenant_id' => $tenantId,
            'sucursal_id' => $sucursalId,
            'usuario_id' => $usuarioId,
            'cliente_id' => $clienteId,
            ...$atributos,
        ]);

        if ($createdAt !== null) {
            $cotizacion->forceFill(['created_at' => $createdAt])->save();
        }

        return $cotizacion;
    }

    public function test_cotizaciones_filtra_q_estado_fechas_vencidas_y_conserva_historicos(): void
    {
        $ctx = $this->contexto();
        $token = 'COT-H6C2';
        $cliente = $this->cliente($ctx['tenant']->id, ['nombre' => 'Cliente '.$token]);
        $clienteB = $this->cliente($ctx['tenant']->id, ['nombre' => 'Otro cliente']);

        $pendiente = $this->cotizacion($ctx['tenant']->id, $ctx['sucursal']->id, $ctx['usuario']->id, $cliente->id, [
            'numero_cotizacion' => 'COT-'.$token,
            'estado' => 'pendiente',
            'total' => 500,
            'fecha_vencimiento' => now()->addDays(10)->toDateString(),
            'created_at' => '2026-01-10 10:00:00',
        ]);
        $vencidaPorFecha = $this->cotizacion($ctx['tenant']->id, $ctx['sucursal']->id, $ctx['usuario']->id, $cliente->id, [
            'numero_cotizacion' => 'COT-VENCIDA-FECHA',
            'estado' => 'pendiente',
            'total' => 300,
            'fecha_vencimiento' => now()->subDays(2)->toDateString(),
            'created_at' => '2026-02-10 10:00:00',
        ]);
        $vencidaEstado = $this->cotizacion($ctx['tenant']->id, $ctx['sucursal']->id, $ctx['usuario']->id, $clienteB->id, [
            'numero_cotizacion' => 'COT-VENCIDA',
            'estado' => 'vencida',
            'total' => 200,
            'fecha_vencimiento' => now()->subDays(1)->toDateString(),
            'created_at' => '2026-03-10 10:00:00',
        ]);
        $convertida = $this->cotizacion($ctx['tenant']->id, $ctx['sucursal']->id, $ctx['usuario']->id, $clienteB->id, [
            'numero_cotizacion' => 'COT-CONVERTIDA',
            'estado' => 'convertida',
            'total' => 100,
            'fecha_vencimiento' => now()->subDays(5)->toDateString(),
            'created_at' => '2026-04-10 10:00:00',
        ]);
        $anulada = $this->cotizacion($ctx['tenant']->id, $ctx['sucursal']->id, $ctx['usuario']->id, $clienteB->id, [
            'numero_cotizacion' => 'COT-ANULADA',
            'estado' => 'anulada',
            'total' => 400,
            'fecha_vencimiento' => now()->addDays(20)->toDateString(),
            'created_at' => '2026-05-10 10:00:00',
        ]);

        $this->getJson('/api/v1/cotizaciones')
            ->assertOk()
            ->assertJsonCount(5, 'data')
            ->assertJsonPath('data.0.id', $anulada->ulid);

        $this->getJson('/api/v1/cotizaciones?q=COT-'.$token)
            ->assertOk()
            ->assertJsonPath('data.0.id', $pendiente->ulid)
            ->assertJsonPath('meta.filtros_aplicados.q', 'COT-'.$token);

        $this->getJson('/api/v1/cotizaciones?q=Cliente '.$token)
            ->assertOk()
            ->assertJsonCount(2, 'data');

        $this->getJson('/api/v1/cotizaciones?filtro_estado=convertida')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $convertida->ulid);

        $this->getJson('/api/v1/cotizaciones?filtro_vencidas=1')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonMissing(['id' => $pendiente->ulid])
            ->assertJsonMissing(['id' => $convertida->ulid]);

        $this->getJson('/api/v1/cotizaciones?desde=2026-02-01&hasta=2026-02-28')
            ->assertOk()
            ->assertJsonPath('data.0.id', $vencidaPorFecha->ulid);

        $this->getJson('/api/v1/cotizaciones?filtro_cliente_id='.$cliente->ulid)
            ->assertOk()
            ->assertJsonCount(2, 'data');

        $this->getJson('/api/v1/cotizaciones?filtro_numero_cotizacion=COT-'.$token)
            ->assertOk()
            ->assertJsonPath('data.0.id', $pendiente->ulid);

        $this->getJson('/api/v1/cotizaciones?filtro_cliente=Cliente '.$token)
            ->assertOk()
            ->assertJsonCount(2, 'data');

        $this->getJson('/api/v1/cotizaciones?desde=2026-03-01&hasta=2026-03-31')
            ->assertOk()
            ->assertJsonPath('data.0.id', $vencidaEstado->ulid);

        $this->getJson('/api/v1/cotizaciones?sort_field=total&sort_order=desc')
            ->assertOk()
            ->assertJsonPath('data.0.id', $pendiente->ulid);
    }

    public function test_cotizaciones_cliente_ajeno_no_devuelve_filas(): void
    {
        $this->contexto();
        $otroTenant = Tenant::factory()->create();
        $clienteAjeno = $this->cliente($otroTenant->id, ['nombre' => 'Cliente ajeno Cotizacion']);

        $this->getJson('/api/v1/cotizaciones?filtro_cliente_id='.$clienteAjeno->ulid)
            ->assertOk()
            ->assertJsonCount(0, 'data');
    }
}
