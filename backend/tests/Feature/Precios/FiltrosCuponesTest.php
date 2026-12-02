<?php

namespace Tests\Feature\Precios;

use App\Modules\Nucleo\Models\Permiso;
use App\Modules\Nucleo\Models\Rol;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Tenant;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Services\TenantContext;
use App\Modules\Precios\Models\Cupon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FiltrosCuponesTest extends TestCase
{
    use RefreshDatabase;

    private function contexto(): array
    {
        $tenant = Tenant::factory()->create();
        app(TenantContext::class)->set($tenant);
        $sucursal = Sucursal::factory()->create(['tenant_id' => $tenant->id, 'nombre' => 'Centro']);
        $usuario = Usuario::factory()->create(['tenant_id' => $tenant->id, 'sucursal_id' => $sucursal->id]);
        $rol = Rol::factory()->create(['tenant_id' => $tenant->id]);
        $rol->permisos()->attach(
            Permiso::firstOrCreate(['nombre' => 'cupones.ver'], ['modulo' => 'cupones', 'accion' => 'ver'])->id,
        );
        $usuario->roles()->attach($rol->id);
        $this->actingAs($usuario);

        return ['tenant' => $tenant, 'sucursal' => $sucursal, 'usuario' => $usuario];
    }

    public function test_cupones_filtra_q_tipo_estado_vigencia_y_conserva_historicos(): void
    {
        $ctx = $this->contexto();
        $token = 'CUP-H6C4';
        $vigente = Cupon::factory()->create([
            'tenant_id' => $ctx['tenant']->id,
            'codigo' => 'VIG-'.$token,
            'nombre' => 'Cupon Vigente '.$token,
            'tipo' => 'porcentaje',
            'fecha_inicio' => now()->subDays(5)->toDateString(),
            'fecha_fin' => now()->addDays(5)->toDateString(),
        ]);
        $sinFechas = Cupon::factory()->create([
            'tenant_id' => $ctx['tenant']->id,
            'codigo' => 'SIN-'.$token,
            'nombre' => 'Cupon Sin Fechas '.$token,
            'tipo' => 'porcentaje',
            'fecha_inicio' => null,
            'fecha_fin' => null,
        ]);
        $vencido = Cupon::factory()->create([
            'tenant_id' => $ctx['tenant']->id,
            'codigo' => 'VEN-'.$token,
            'nombre' => 'Cupon Vencido '.$token,
            'tipo' => 'monto_fijo',
            'monto' => 10,
            'fecha_inicio' => now()->subDays(10)->toDateString(),
            'fecha_fin' => now()->subDay()->toDateString(),
        ]);
        $futuro = Cupon::factory()->create([
            'tenant_id' => $ctx['tenant']->id,
            'codigo' => 'FUT-'.$token,
            'nombre' => 'Cupon Futuro '.$token,
            'tipo' => 'porcentaje',
            'fecha_inicio' => now()->addDay()->toDateString(),
            'fecha_fin' => now()->addDays(10)->toDateString(),
        ]);
        $inactivo = Cupon::factory()->create([
            'tenant_id' => $ctx['tenant']->id,
            'codigo' => 'INA-'.$token,
            'nombre' => 'Cupon Inactivo '.$token,
            'tipo' => 'porcentaje',
            'activo' => false,
        ]);

        $this->getJson('/api/v1/cupones')
            ->assertOk()
            ->assertJsonCount(4, 'data')
            ->assertJsonPath('data.0.id', $futuro->id)
            ->assertJsonPath('data.1.id', $sinFechas->id)
            ->assertJsonPath('data.2.id', $vencido->id)
            ->assertJsonPath('data.3.id', $vigente->id)
            ->assertJsonPath('meta.filtros_aplicados.activo', true)
            ->assertJsonMissing(['id' => $inactivo->id]);

        $this->getJson('/api/v1/cupones?q=VIG-'.$token)
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $vigente->id);

        $this->getJson('/api/v1/cupones?q=Vencido')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $vencido->id);

        $this->getJson('/api/v1/cupones?filtro_vigencia=vigentes')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('meta.filtros_aplicados.vigencia', true)
            ->assertJsonMissing(['id' => $vencido->id])
            ->assertJsonMissing(['id' => $futuro->id]);

        $this->getJson('/api/v1/cupones?filtro_vigencia=vencidos')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $vencido->id);

        $this->getJson('/api/v1/cupones?filtro_vigencia=futuros')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $futuro->id);

        $this->getJson('/api/v1/cupones?filtro_tipo=monto_fijo')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $vencido->id);

        $this->getJson('/api/v1/cupones?filtro_activo=')
            ->assertOk()
            ->assertJsonCount(5, 'data');

        $this->getJson('/api/v1/cupones?filtro_activo=0')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $inactivo->id);

        $this->getJson('/api/v1/cupones?sort_field=codigo&sort_order=asc')
            ->assertOk()
            ->assertJsonPath('data.0.id', $futuro->id);
    }
}
