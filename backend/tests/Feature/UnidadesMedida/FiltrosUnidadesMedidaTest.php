<?php

namespace Tests\Feature\UnidadesMedida;

use App\Modules\Nucleo\Models\Permiso;
use App\Modules\Nucleo\Models\Rol;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Tenant;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Services\TenantContext;
use App\Modules\UnidadesMedida\Models\UnidadMedida;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FiltrosUnidadesMedidaTest extends TestCase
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

    public function test_unidades_medida_filtra_q_tipo_estado_incluye_globales(): void
    {
        $ctx = $this->contexto();
        $token = 'H6C4';
        $global = UnidadMedida::factory()->global()->create([
            'nombre' => 'Unidad Global',
            'abreviatura' => 'ug4',
            'tipo' => 'entero',
        ]);
        $kilogramo = UnidadMedida::factory()->create([
            'tenant_id' => $ctx['tenant']->id,
            'nombre' => 'Kilogramo '.$token,
            'abreviatura' => 'kg4',
            'tipo' => 'fraccionario',
        ]);
        $inactiva = UnidadMedida::factory()->create([
            'tenant_id' => $ctx['tenant']->id,
            'nombre' => 'Inactiva '.$token,
            'abreviatura' => 'in4',
            'tipo' => 'entero',
            'activo' => false,
        ]);
        $otroTenant = Tenant::factory()->create();
        UnidadMedida::factory()->create([
            'tenant_id' => $otroTenant->id,
            'nombre' => 'Ajena '.$token,
            'abreviatura' => 'aj4',
            'tipo' => 'entero',
        ]);

        // Default: solo activas del tenant + globales (incluye la "Pieza" sembrada).
        $this->getJson('/api/v1/unidades-medida')
            ->assertOk()
            ->assertJsonCount(3, 'data')
            ->assertJsonPath('data.0.id', $kilogramo->id)
            ->assertJsonFragment(['id' => $global->id])
            ->assertJsonPath('meta.filtros_aplicados.activo', true)
            ->assertJsonMissing(['id' => $inactiva->id]);

        $this->getJson('/api/v1/unidades-medida?q=Kilogramo')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $kilogramo->id)
            ->assertJsonPath('meta.filtros_aplicados.q', 'Kilogramo');

        $this->getJson('/api/v1/unidades-medida?q=ug4')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $global->id);

        $this->getJson('/api/v1/unidades-medida?filtro_tipo=fraccionario')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $kilogramo->id);

        $this->getJson('/api/v1/unidades-medida?filtro_activo=')
            ->assertOk()
            ->assertJsonCount(4, 'data');

        $this->getJson('/api/v1/unidades-medida?filtro_activo=0')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $inactiva->id);

        $this->getJson('/api/v1/unidades-medida?sort_field=abreviatura&sort_order=desc')
            ->assertOk()
            ->assertJsonPath('data.0.id', $global->id);

        $this->getJson('/api/v1/unidades-medida?filtro_activo=')
            ->assertOk()
            ->assertJsonMissing(['nombre' => 'Ajena '.$token]);
    }
}
