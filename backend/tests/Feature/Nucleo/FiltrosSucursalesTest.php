<?php

namespace Tests\Feature\Nucleo;

use App\Modules\Nucleo\Models\Permiso;
use App\Modules\Nucleo\Models\Rol;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Tenant;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Services\TenantContext;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FiltrosSucursalesTest extends TestCase
{
    use RefreshDatabase;

    private function contexto(): array
    {
        $tenant = Tenant::factory()->create();
        app(TenantContext::class)->set($tenant);
        $centro = Sucursal::factory()->create(['tenant_id' => $tenant->id, 'nombre' => 'Centro']);
        $usuario = Usuario::factory()->create(['tenant_id' => $tenant->id, 'sucursal_id' => $centro->id]);
        $rol = Rol::factory()->create(['tenant_id' => $tenant->id]);
        $rol->permisos()->attach(
            Permiso::firstOrCreate(['nombre' => 'sucursales.ver'], ['modulo' => 'sucursales', 'accion' => 'ver'])->id,
        );
        $usuario->roles()->attach($rol->id);
        $this->actingAs($usuario);

        return ['tenant' => $tenant, 'centro' => $centro, 'usuario' => $usuario];
    }

    public function test_sucursales_administracion_ordena_por_created_at_y_filtra(): void
    {
        $ctx = $this->contexto();
        $token = 'SUC-H6C4';
        $antigua = Sucursal::factory()->create(['tenant_id' => $ctx['tenant']->id, 'nombre' => 'Antigua '.$token]);
        $reciente = Sucursal::factory()->create(['tenant_id' => $ctx['tenant']->id, 'nombre' => 'Reciente '.$token]);
        $inactiva = Sucursal::factory()->create([
            'tenant_id' => $ctx['tenant']->id,
            'nombre' => 'Inactiva '.$token,
            'activo' => false,
        ]);
        $otroTenant = Tenant::factory()->create();
        Sucursal::factory()->create(['tenant_id' => $otroTenant->id, 'nombre' => 'Ajena '.$token]);

        $ctx['centro']->forceFill(['created_at' => '2025-12-01 10:00:00'])->save();
        $antigua->forceFill(['created_at' => '2026-01-10 10:00:00'])->save();
        $reciente->forceFill(['created_at' => '2026-02-10 10:00:00'])->save();
        $inactiva->forceFill(['created_at' => '2026-03-10 10:00:00'])->save();

        $this->getJson('/api/v1/administracion/sucursales')
            ->assertOk()
            ->assertJsonCount(4, 'data')
            ->assertJsonStructure(['meta' => ['total', 'page', 'rows', 'filtros_aplicados', 'permisos', 'limite']])
            ->assertJsonMissing(['nombre' => 'Ajena '.$token]);

        $this->getJson('/api/v1/administracion/sucursales?sort_field=created_at&sort_order=desc')
            ->assertOk()
            ->assertJsonPath('data.0.id', $inactiva->id)
            ->assertJsonPath('data.1.id', $reciente->id)
            ->assertJsonPath('data.2.id', $antigua->id);

        $this->getJson('/api/v1/administracion/sucursales?sort_field=created_at&sort_order=asc')
            ->assertOk()
            ->assertJsonPath('data.0.id', $ctx['centro']->id)
            ->assertJsonPath('data.1.id', $antigua->id);

        $this->getJson('/api/v1/administracion/sucursales?q='.$token)
            ->assertOk()
            ->assertJsonCount(3, 'data');

        $this->getJson('/api/v1/administracion/sucursales?filtro_activo=0')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $inactiva->id);
    }
}
