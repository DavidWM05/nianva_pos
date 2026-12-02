<?php

namespace Tests\Feature\Nucleo;

use App\Modules\Nucleo\Models\MetodoPago;
use App\Modules\Nucleo\Models\Permiso;
use App\Modules\Nucleo\Models\Rol;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Tenant;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Services\TenantContext;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FiltrosMetodosPagoTest extends TestCase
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
            Permiso::firstOrCreate(['nombre' => 'metodos_pago.ver'], ['modulo' => 'metodos_pago', 'accion' => 'ver'])->id,
        );
        $usuario->roles()->attach($rol->id);
        $this->actingAs($usuario);

        return ['tenant' => $tenant, 'sucursal' => $sucursal, 'usuario' => $usuario];
    }

    public function test_metodos_pago_filtra_q_tipo_estado_incluye_globales_y_conserva_selector(): void
    {
        $ctx = $this->contexto();
        $token = 'MP-H6C4';
        $global = MetodoPago::factory()->global()->create(['nombre' => 'Efectivo Global', 'tipo' => 'efectivo']);
        $activo = MetodoPago::factory()->create([
            'tenant_id' => $ctx['tenant']->id,
            'nombre' => 'Vales '.$token,
            'tipo' => 'otro',
        ]);
        $inactivo = MetodoPago::factory()->create([
            'tenant_id' => $ctx['tenant']->id,
            'nombre' => 'Inactivo '.$token,
            'tipo' => 'digital',
            'activo' => false,
        ]);
        $otroTenant = Tenant::factory()->create();
        MetodoPago::factory()->create([
            'tenant_id' => $otroTenant->id,
            'nombre' => 'Ajeno '.$token,
            'tipo' => 'tarjeta',
        ]);

        // El catalogo arranca con el metodo global sembrado "Efectivo" por la migracion.
        $this->getJson('/api/v1/metodos-pago')
            ->assertOk()
            ->assertJsonCount(3, 'data')
            ->assertJsonFragment(['id' => $global->id, 'es_global' => true])
            ->assertJsonFragment(['id' => $activo->id, 'es_global' => false])
            ->assertJsonPath('meta.filtros_aplicados.activo', true)
            ->assertJsonMissing(['id' => $inactivo->id]);

        $this->getJson('/api/v1/metodos-pago?q='.$token)
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $activo->id)
            ->assertJsonPath('meta.filtros_aplicados.q', $token);

        // Parametro historico filtro_nombre.
        $this->getJson('/api/v1/metodos-pago?filtro_nombre=vales')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $activo->id);

        // Sembrado + el nuestro comparten tipo efectivo.
        $this->getJson('/api/v1/metodos-pago?filtro_tipo=efectivo')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonFragment(['id' => $global->id]);

        $this->getJson('/api/v1/metodos-pago?filtro_activo=')
            ->assertOk()
            ->assertJsonCount(4, 'data');

        $this->getJson('/api/v1/metodos-pago?filtro_activo=0')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $inactivo->id);

        $this->getJson('/api/v1/metodos-pago?sort_field=tipo&sort_order=desc')
            ->assertOk()
            ->assertJsonPath('data.0.id', $activo->id);

        // El selector del TPV sigue recibiendo la lista plana sin meta.
        $this->getJson('/api/v1/metodos-pago?solo_activos=1')
            ->assertOk()
            ->assertJsonCount(3, 'data')
            ->assertJsonMissingPath('meta');

        $this->getJson('/api/v1/metodos-pago?filtro_activo=')
            ->assertOk()
            ->assertJsonMissing(['nombre' => 'Ajeno '.$token]);
    }
}
