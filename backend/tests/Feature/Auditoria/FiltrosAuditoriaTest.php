<?php

namespace Tests\Feature\Auditoria;

use App\Modules\Auditoria\Models\Auditoria;
use App\Modules\Nucleo\Models\Permiso;
use App\Modules\Nucleo\Models\Rol;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Tenant;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Services\TenantContext;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FiltrosAuditoriaTest extends TestCase
{
    use RefreshDatabase;

    private function contexto(): array
    {
        $tenant = Tenant::factory()->create();
        app(TenantContext::class)->set($tenant);
        $sucursal = Sucursal::factory()->create(['tenant_id' => $tenant->id]);
        $usuario = Usuario::factory()->create(['tenant_id' => $tenant->id, 'sucursal_id' => $sucursal->id]);
        $rol = Rol::factory()->create(['tenant_id' => $tenant->id]);
        $rol->permisos()->attach(Permiso::firstOrCreate(['nombre' => 'auditoria.ver'], ['modulo' => 'auditoria', 'accion' => 'ver'])->id);
        $usuario->roles()->attach($rol->id);
        $this->actingAs($usuario);

        return ['tenant' => $tenant, 'usuario' => $usuario];
    }

    public function test_auditoria_conserva_tabla_usuario_fechas_y_agrega_accion(): void
    {
        $ctx = $this->contexto();
        Auditoria::query()->delete();
        $alta = Auditoria::create([
            'tenant_id' => $ctx['tenant']->id, 'usuario_id' => $ctx['usuario']->id,
            'tabla_afectada' => 'clientes', 'accion' => 'create', 'registro_id' => 1,
            'cambios' => [], 'ip' => '127.0.0.1', 'user_agent' => 'phpunit',
        ]);
        $alta->forceFill(['created_at' => '2026-01-10 10:00:00'])->save();
        $cambio = Auditoria::create([
            'tenant_id' => $ctx['tenant']->id, 'usuario_id' => $ctx['usuario']->id,
            'tabla_afectada' => 'productos', 'accion' => 'update', 'registro_id' => 2,
            'cambios' => [], 'ip' => '127.0.0.1', 'user_agent' => 'phpunit',
        ]);
        $cambio->forceFill(['created_at' => '2026-02-10 10:00:00'])->save();

        $this->getJson('/api/v1/auditoria/global')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.id', $cambio->id)
            ->assertJsonPath('meta.tablas.0', 'clientes');

        $this->getJson('/api/v1/auditoria/global?tabla=clientes')
            ->assertOk()
            ->assertJsonPath('data.0.id', $alta->id);
        $this->getJson('/api/v1/auditoria/global?usuario_id='.$ctx['usuario']->id)
            ->assertOk()
            ->assertJsonCount(2, 'data');
        $this->getJson('/api/v1/auditoria/global?fecha_desde=2026-02-01&fecha_hasta=2026-02-28')
            ->assertOk()
            ->assertJsonPath('data.0.id', $cambio->id);
        $this->getJson('/api/v1/auditoria/global?accion=create')
            ->assertOk()
            ->assertJsonPath('data.0.id', $alta->id)
            ->assertJsonPath('meta.acciones.0', 'create');
        $this->getJson('/api/v1/auditoria/global?sort_field=created_at&sort_order=asc')
            ->assertOk()
            ->assertJsonPath('data.0.id', $alta->id);
    }
}
