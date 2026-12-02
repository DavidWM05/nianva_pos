<?php

namespace Tests\Feature\Inventario;

use App\Modules\Inventario\Models\Proveedor;
use App\Modules\Nucleo\Models\Permiso;
use App\Modules\Nucleo\Models\Rol;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Tenant;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Services\TenantContext;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FiltrosProveedoresTest extends TestCase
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

    public function test_proveedores_filtra_q_estado_y_conserva_el_selector(): void
    {
        $ctx = $this->contexto();
        $token = 'PROV-H6C4';
        $algodones = Proveedor::factory()->create([
            'tenant_id' => $ctx['tenant']->id,
            'razon_social' => 'Algodones '.$token,
            'rfc' => 'RFC-AAA-'.$token,
            'telefono' => '5551111',
        ]);
        $zapatos = Proveedor::factory()->create([
            'tenant_id' => $ctx['tenant']->id,
            'razon_social' => 'Zapatos '.$token,
            'rfc' => 'RFC-BBB-'.$token,
            'telefono' => '5552222',
        ]);
        $inactivo = Proveedor::factory()->create([
            'tenant_id' => $ctx['tenant']->id,
            'razon_social' => 'Inactivo '.$token,
            'rfc' => 'RFC-CCC-'.$token,
            'telefono' => '5553333',
            'activo' => false,
        ]);
        $otroTenant = Tenant::factory()->create();
        Proveedor::factory()->create([
            'tenant_id' => $otroTenant->id,
            'razon_social' => 'Ajeno '.$token,
            'rfc' => 'RFC-AJENA',
            'telefono' => '5554444',
        ]);

        // El consumidor (CompraService/ProveedorBuscadorService) pide sin parametros:
        // contrato historico, lista plana de activos ordenada por razon social.
        $this->getJson('/api/v1/proveedores')
            ->assertOk()
            ->assertJsonMissingPath('meta')
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.id', $algodones->id)
            ->assertJsonPath('data.1.id', $zapatos->id);

        $this->getJson('/api/v1/proveedores?solo_activos=1')
            ->assertOk()
            ->assertJsonMissingPath('meta')
            ->assertJsonCount(2, 'data');

        // Modo listado (con parametros de listado): paginado y con meta.
        $this->getJson('/api/v1/proveedores?rows=25')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('meta.filtros_aplicados.activo', true)
            ->assertJsonPath('data.0.id', $algodones->id);

        $this->getJson('/api/v1/proveedores?rows=25&q=RFC-BBB-'.$token)
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $zapatos->id)
            ->assertJsonPath('meta.filtros_aplicados.q', 'RFC-BBB-'.$token);

        $this->getJson('/api/v1/proveedores?rows=25&q=5551111')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $algodones->id);

        $this->getJson('/api/v1/proveedores?rows=25&q='.$token)
            ->assertOk()
            ->assertJsonCount(2, 'data');

        $this->getJson('/api/v1/proveedores?rows=25&filtro_activo=')
            ->assertOk()
            ->assertJsonCount(3, 'data');

        $this->getJson('/api/v1/proveedores?rows=25&filtro_activo=0')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $inactivo->id);

        $this->getJson('/api/v1/proveedores?rows=25&sort_field=razon_social&sort_order=desc')
            ->assertOk()
            ->assertJsonPath('data.0.id', $zapatos->id);

        // Ningun proveedor de otro tenant aparece.
        $this->getJson('/api/v1/proveedores?rows=25&filtro_activo=')
            ->assertOk()
            ->assertJsonMissing(['rfc' => 'RFC-AJENA']);
    }
}
