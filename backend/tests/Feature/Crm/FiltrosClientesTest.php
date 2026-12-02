<?php

namespace Tests\Feature\Crm;

use App\Modules\Crm\Models\Cliente;
use App\Modules\Nucleo\Models\Permiso;
use App\Modules\Nucleo\Models\Rol;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Tenant;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Services\TenantContext;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FiltrosClientesTest extends TestCase
{
    use RefreshDatabase;

    private function contexto(): array
    {
        $tenant = Tenant::factory()->create();
        app(TenantContext::class)->set($tenant);
        $sucursal = Sucursal::factory()->create(['tenant_id' => $tenant->id, 'nombre' => 'Centro']);
        $usuario = Usuario::factory()->create(['tenant_id' => $tenant->id, 'sucursal_id' => $sucursal->id]);
        $rol = Rol::factory()->create(['tenant_id' => $tenant->id]);
        foreach (['clientes.ver' => 'clientes'] as $nombre => $modulo) {
            $rol->permisos()->attach(Permiso::firstOrCreate(['nombre' => $nombre], ['modulo' => $modulo, 'accion' => 'ver'])->id);
        }
        $usuario->roles()->attach($rol->id);
        $this->actingAs($usuario);

        return ['tenant' => $tenant, 'sucursal' => $sucursal, 'usuario' => $usuario];
    }

    private function cliente(int $tenantId, array $atributos = []): Cliente
    {
        return Cliente::factory()->create(['tenant_id' => $tenantId, ...$atributos]);
    }

    public function test_clientes_filtra_q_rfc_telefono_estado_fecha_y_conserva_historicos(): void
    {
        $ctx = $this->contexto();
        $token = 'CLI-H6C1';
        $activo = $this->cliente($ctx['tenant']->id, [
            'nombre' => 'Ana '.$token,
            'rfc' => 'RFC'.$token,
            'telefono' => '555'.$token,
        ]);
        $inactivo = $this->cliente($ctx['tenant']->id, [
            'nombre' => 'Beto '.$token,
            'activo' => false,
        ]);
        $activo->forceFill(['fecha_registro' => '2026-01-10 10:00:00'])->save();
        $inactivo->forceFill(['fecha_registro' => '2026-02-10 10:00:00'])->save();

        $this->getJson('/api/v1/clientes?q=Ana '.$token)
            ->assertOk()
            ->assertJsonPath('data.0.id', $activo->ulid)
            ->assertJsonPath('meta.filtros_aplicados.q', 'Ana '.$token);

        $this->getJson('/api/v1/clientes?q=RFC'.$token)->assertOk()->assertJsonPath('data.0.id', $activo->ulid);
        $this->getJson('/api/v1/clientes?q=555'.$token)->assertOk()->assertJsonPath('data.0.id', $activo->ulid);

        $this->getJson('/api/v1/clientes')
            ->assertOk()
            ->assertJsonMissing(['id' => $inactivo->ulid])
            ->assertJsonPath('meta.filtros_aplicados.activo', true);

        $this->getJson('/api/v1/clientes?filtro_activo=')
            ->assertOk()
            ->assertJsonCount(3, 'data');

        $this->getJson('/api/v1/clientes?filtro_fecha_registro_desde=2026-02-01&filtro_fecha_registro_hasta=2026-02-28&filtro_activo=')
            ->assertOk()
            ->assertJsonPath('data.0.id', $inactivo->ulid)
            ->assertJsonPath('meta.filtros_aplicados.fecha_registro_desde', '2026-02-01');

        $this->getJson('/api/v1/clientes?filtro_nombre=Ana '.$token)
            ->assertOk()
            ->assertJsonPath('data.0.id', $activo->ulid);
        $this->getJson('/api/v1/clientes?filtro_documento_fiscal='.$activo->documento_fiscal)
            ->assertOk()
            ->assertJsonPath('data.0.id', $activo->ulid);
    }
}
