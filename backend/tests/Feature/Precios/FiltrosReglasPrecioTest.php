<?php

namespace Tests\Feature\Precios;

use App\Modules\Inventario\Models\Categoria;
use App\Modules\Nucleo\Models\Permiso;
use App\Modules\Nucleo\Models\Rol;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Tenant;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Services\TenantContext;
use App\Modules\Precios\Models\ReglaPrecio;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FiltrosReglasPrecioTest extends TestCase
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
            Permiso::firstOrCreate(['nombre' => 'reglas_precio.ver'], ['modulo' => 'reglas_precio', 'accion' => 'ver'])->id,
        );
        $usuario->roles()->attach($rol->id);
        $this->actingAs($usuario);

        return ['tenant' => $tenant, 'sucursal' => $sucursal, 'usuario' => $usuario];
    }

    public function test_reglas_precio_filtra_q_tipo_estado_vigencia_categoria_y_conserva_historicos(): void
    {
        $ctx = $this->contexto();
        $token = 'REG-H6C4';
        $categoria = Categoria::factory()->create(['tenant_id' => $ctx['tenant']->id, 'nombre' => 'Categoria '.$token]);
        $otroTenant = Tenant::factory()->create();
        $categoriaAjena = Categoria::factory()->create(['tenant_id' => $otroTenant->id, 'nombre' => 'Ajena '.$token]);

        $propia = ReglaPrecio::factory()->create([
            'tenant_id' => $ctx['tenant']->id,
            'nombre' => 'Regla Propia '.$token,
            'tipo' => 'porcentaje',
            'aplica_a' => 'categoria',
            'categoria_id' => $categoria->id,
            'fecha_inicio' => now()->subDays(5)->toDateString(),
            'fecha_fin' => now()->addDays(5)->toDateString(),
        ]);
        $vencida = ReglaPrecio::factory()->create([
            'tenant_id' => $ctx['tenant']->id,
            'nombre' => 'Regla Vencida '.$token,
            'tipo' => 'nxm',
            'cantidad_compra' => 2,
            'cantidad_paga' => 1,
            'fecha_inicio' => now()->subDays(10)->toDateString(),
            'fecha_fin' => now()->subDay()->toDateString(),
        ]);
        $futura = ReglaPrecio::factory()->create([
            'tenant_id' => $ctx['tenant']->id,
            'nombre' => 'Regla Futura '.$token,
            'tipo' => 'monto_fijo',
            'monto' => 5,
            'fecha_inicio' => now()->addDay()->toDateString(),
            'fecha_fin' => now()->addDays(10)->toDateString(),
        ]);
        $inactiva = ReglaPrecio::factory()->create([
            'tenant_id' => $ctx['tenant']->id,
            'nombre' => 'Regla Inactiva '.$token,
            'activo' => false,
        ]);
        $ajena = ReglaPrecio::factory()->create([
            'tenant_id' => $otroTenant->id,
            'nombre' => 'Regla Ajena '.$token,
            'aplica_a' => 'categoria',
            'categoria_id' => $categoriaAjena->id,
        ]);

        $this->getJson('/api/v1/reglas-precio')
            ->assertOk()
            ->assertJsonCount(3, 'data')
            ->assertJsonPath('data.0.id', $futura->id)
            ->assertJsonPath('data.1.id', $propia->id)
            ->assertJsonPath('data.2.id', $vencida->id)
            ->assertJsonPath('data.1.categoria.id', $categoria->id)
            ->assertJsonPath('meta.filtros_aplicados.activo', true)
            ->assertJsonMissing(['id' => $inactiva->id])
            ->assertJsonMissing(['id' => $ajena->id]);

        $this->getJson('/api/v1/reglas-precio?q='.$token)
            ->assertOk()
            ->assertJsonCount(3, 'data')
            ->assertJsonPath('meta.filtros_aplicados.q', $token);

        $this->getJson('/api/v1/reglas-precio?filtro_tipo=nxm')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $vencida->id);

        $this->getJson('/api/v1/reglas-precio?filtro_categoria_id='.$categoria->id)
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $propia->id)
            ->assertJsonPath('meta.filtros_aplicados.categoria_id', (string) $categoria->id);

        // Una categoria de otro tenant no filtra filas.
        $this->getJson('/api/v1/reglas-precio?filtro_categoria_id='.$categoriaAjena->id)
            ->assertOk()
            ->assertJsonCount(0, 'data');

        $this->getJson('/api/v1/reglas-precio?filtro_vigencia=vigentes')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $propia->id)
            ->assertJsonPath('meta.filtros_aplicados.vigencia', true);

        $this->getJson('/api/v1/reglas-precio?filtro_vigencia=vencidos')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $vencida->id);

        $this->getJson('/api/v1/reglas-precio?filtro_vigencia=futuros')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $futura->id);

        $this->getJson('/api/v1/reglas-precio?filtro_activo=')
            ->assertOk()
            ->assertJsonCount(4, 'data');

        $this->getJson('/api/v1/reglas-precio?filtro_activo=0')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $inactiva->id);

        $this->getJson('/api/v1/reglas-precio?sort_field=fecha_inicio&sort_order=asc')
            ->assertOk()
            ->assertJsonPath('data.0.id', $vencida->id);
    }
}
