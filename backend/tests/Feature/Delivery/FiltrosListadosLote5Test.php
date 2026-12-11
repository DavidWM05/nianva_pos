<?php

namespace Tests\Feature\Delivery;

use App\Modules\Crm\Models\Cliente;
use App\Modules\Delivery\Models\Pedido;
use App\Modules\Nucleo\Models\Permiso;
use App\Modules\Nucleo\Models\Rol;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Tenant;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Services\TenantContext;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FiltrosListadosLote5Test extends TestCase
{
    use RefreshDatabase;

    public function test_pedidos_filtran_por_q(): void
    {
        $token = 'unico-'.bin2hex(random_bytes(5));
        $tenant = Tenant::factory()->create();
        $sucursal = Sucursal::factory()->create(['tenant_id' => $tenant->id]);
        $rol = Rol::factory()->create(['tenant_id' => $tenant->id, 'es_sistema' => false]);
        $ids = [];
        foreach (['pedidos.ver'] as $nombre) {
            [$modulo, $accion] = explode('.', $nombre);
            $ids[] = Permiso::firstOrCreate(['nombre' => $nombre], ['modulo' => $modulo, 'accion' => $accion])->id;
        }
        $rol->permisos()->attach($ids);
        $usuario = Usuario::factory()->create(['tenant_id' => $tenant->id, 'sucursal_id' => $sucursal->id]);
        $usuario->roles()->attach($rol->id);
        $cliente = Cliente::factory()->create(['tenant_id' => $tenant->id, 'nombre' => 'Cliente '.$token]);
        Pedido::factory()->create([
            'tenant_id' => $tenant->id,
            'sucursal_id' => $sucursal->id,
            'cliente_id' => $cliente->id,
            'numero_pedido' => 'PED-'.$token,
        ]);

        app(TenantContext::class)->set($tenant);
        $this->actingAs($usuario);

        $this->getJson('/api/v1/pedidos?q='.urlencode($token))
            ->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('meta.filtros_aplicados.q', $token);
        $this->getJson('/api/v1/pedidos?q=no-existe')
            ->assertOk()
            ->assertJsonPath('meta.total', 0);
    }
}
