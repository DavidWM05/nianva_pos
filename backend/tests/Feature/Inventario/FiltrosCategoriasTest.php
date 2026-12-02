<?php

namespace Tests\Feature\Inventario;

use App\Modules\Inventario\Models\Categoria;
use App\Modules\Nucleo\Models\Permiso;
use App\Modules\Nucleo\Models\Rol;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Tenant;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Services\TenantContext;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FiltrosCategoriasTest extends TestCase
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

    public function test_categorias_filtra_q_estado_y_orden_y_conserva_historicos(): void
    {
        $ctx = $this->contexto();
        $token = 'CAT-H6C4';
        $antigua = Categoria::factory()->create(['tenant_id' => $ctx['tenant']->id, 'nombre' => 'Abarrotes '.$token]);
        $reciente = Categoria::factory()->create(['tenant_id' => $ctx['tenant']->id, 'nombre' => 'Bebidas '.$token]);
        $inactiva = Categoria::factory()->create([
            'tenant_id' => $ctx['tenant']->id,
            'nombre' => 'Z-- inactiva '.$token,
            'activo' => false,
        ]);
        $otroTenant = Tenant::factory()->create();
        Categoria::factory()->create(['tenant_id' => $otroTenant->id, 'nombre' => 'Otra '.$token]);

        $antigua->forceFill(['created_at' => '2026-01-10 10:00:00'])->save();
        $reciente->forceFill(['created_at' => '2026-02-10 10:00:00'])->save();
        $inactiva->forceFill(['created_at' => '2026-03-10 10:00:00'])->save();

        // Default: solo activos del tenant y nombre A-Z.
        $this->getJson('/api/v1/categorias')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.nombre', 'Abarrotes '.$token)
            ->assertJsonPath('data.1.nombre', 'Bebidas '.$token)
            ->assertJsonPath('meta.filtros_aplicados.activo', true)
            ->assertJsonMissing(['id' => $inactiva->id]);

        $this->getJson('/api/v1/categorias?q='.$token)
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('meta.filtros_aplicados.q', $token);

        // Parametro historico filtro_nombre.
        $this->getJson('/api/v1/categorias?filtro_nombre=bebi')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $reciente->id);

        // Vacio desactiva el default y trae todos los del tenant.
        $this->getJson('/api/v1/categorias?filtro_activo=')
            ->assertOk()
            ->assertJsonCount(3, 'data');

        $this->getJson('/api/v1/categorias?filtro_activo=0')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $inactiva->id);

        $this->getJson('/api/v1/categorias?sort_field=created_at&sort_order=desc&filtro_activo=')
            ->assertOk()
            ->assertJsonPath('data.0.id', $inactiva->id)
            ->assertJsonPath('data.2.id', $antigua->id);

        $this->getJson('/api/v1/categorias?sort_field=created_at&sort_order=asc&filtro_activo=')
            ->assertOk()
            ->assertJsonPath('data.0.id', $antigua->id);

        // El selector historico sigue devolviendo la lista plana.
        $this->getJson('/api/v1/categorias?solo_activos=1')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonMissingPath('meta');
    }
}
