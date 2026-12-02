<?php

namespace Tests\Feature\Inventario;

use App\Modules\Inventario\Models\Departamento;
use App\Modules\Nucleo\Models\Permiso;
use App\Modules\Nucleo\Models\Rol;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Tenant;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Services\TenantContext;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FiltrosDepartamentosTest extends TestCase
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
            Permiso::firstOrCreate(['nombre' => 'inventario.ver'], ['modulo' => 'inventario', 'accion' => 'ver'])->id,
        );
        $usuario->roles()->attach($rol->id);
        $this->actingAs($usuario);

        return ['tenant' => $tenant, 'sucursal' => $sucursal, 'usuario' => $usuario];
    }

    public function test_departamentos_filtra_q_estado_y_orden_y_conserva_historicos(): void
    {
        $ctx = $this->contexto();
        $token = 'DEP-H6C4';
        $antiguo = Departamento::factory()->create(['tenant_id' => $ctx['tenant']->id, 'nombre' => 'Abarrotes '.$token]);
        $reciente = Departamento::factory()->create(['tenant_id' => $ctx['tenant']->id, 'nombre' => 'Bebidas '.$token]);
        $inactivo = Departamento::factory()->create([
            'tenant_id' => $ctx['tenant']->id,
            'nombre' => 'Z-- inactivo '.$token,
            'activo' => false,
        ]);
        $otroTenant = Tenant::factory()->create();
        Departamento::factory()->create(['tenant_id' => $otroTenant->id, 'nombre' => 'Otro '.$token]);

        $antiguo->forceFill(['created_at' => '2026-01-10 10:00:00'])->save();
        $reciente->forceFill(['created_at' => '2026-02-10 10:00:00'])->save();
        $inactivo->forceFill(['created_at' => '2026-03-10 10:00:00'])->save();

        $this->getJson('/api/v1/departamentos')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.nombre', 'Abarrotes '.$token)
            ->assertJsonPath('data.1.nombre', 'Bebidas '.$token)
            ->assertJsonPath('meta.filtros_aplicados.activo', true)
            ->assertJsonMissing(['id' => $inactivo->id]);

        $this->getJson('/api/v1/departamentos?q='.$token)
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('meta.filtros_aplicados.q', $token);

        $this->getJson('/api/v1/departamentos?filtro_nombre=bebi')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $reciente->id);

        $this->getJson('/api/v1/departamentos?filtro_activo=')
            ->assertOk()
            ->assertJsonCount(3, 'data');

        $this->getJson('/api/v1/departamentos?filtro_activo=0')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $inactivo->id);

        $this->getJson('/api/v1/departamentos?sort_field=created_at&sort_order=desc&filtro_activo=')
            ->assertOk()
            ->assertJsonPath('data.0.id', $inactivo->id)
            ->assertJsonPath('data.2.id', $antiguo->id);

        $this->getJson('/api/v1/departamentos?sort_field=created_at&sort_order=asc&filtro_activo=')
            ->assertOk()
            ->assertJsonPath('data.0.id', $antiguo->id);

        $this->getJson('/api/v1/departamentos?solo_activos=1')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonMissingPath('meta');
    }
}
