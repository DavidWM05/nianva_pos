<?php

namespace Tests\Feature\Gastos;

use App\Modules\Gastos\Models\Gasto;
use App\Modules\Nucleo\Models\Permiso;
use App\Modules\Nucleo\Models\Rol;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Tenant;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Services\TenantContext;
use App\Modules\Tpv\Models\CajaSesion;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FiltrosGastosTest extends TestCase
{
    use RefreshDatabase;

    private function contexto(): array
    {
        $tenant = Tenant::factory()->create();
        app(TenantContext::class)->set($tenant);
        $sucursal = Sucursal::factory()->create(['tenant_id' => $tenant->id, 'nombre' => 'Centro']);
        $usuario = Usuario::factory()->create(['tenant_id' => $tenant->id, 'sucursal_id' => $sucursal->id]);
        $rol = Rol::factory()->create(['tenant_id' => $tenant->id]);
        $permiso = Permiso::firstOrCreate(['nombre' => 'gastos.ver'], ['modulo' => 'gastos', 'accion' => 'ver']);
        $rol->permisos()->attach($permiso->id);
        $usuario->roles()->attach($rol->id);
        $this->actingAs($usuario);
        $caja = CajaSesion::factory()->create(['sucursal_id' => $sucursal->id, 'usuario_id' => $usuario->id]);

        return ['tenant' => $tenant, 'sucursal' => $sucursal, 'usuario' => $usuario, 'caja' => $caja];
    }

    private function gasto(array $ctx, string $descripcion, float $monto, string $fecha): Gasto
    {
        $gasto = Gasto::factory()->create([
            'caja_sesion_id' => $ctx['caja']->id,
            'sucursal_id' => $ctx['sucursal']->id,
            'usuario_id' => $ctx['usuario']->id,
            'descripcion' => $descripcion,
            'monto' => $monto,
        ]);
        $gasto->forceFill(['fecha' => $fecha])->save();

        return $gasto;
    }

    public function test_gastos_filtra_q_fecha_monto_y_conserva_caja(): void
    {
        $ctx = $this->contexto();
        $filtrado = $this->gasto($ctx, 'Compra de bolsas H6C3', 250, '2026-02-10 10:00:00');
        $this->gasto($ctx, 'Luz', 100, '2026-01-10 10:00:00');

        $this->getJson('/api/v1/gastos?caja_sesion_id='.$ctx['caja']->ulid)
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.id', $filtrado->ulid);

        $this->getJson('/api/v1/gastos?caja_sesion_id='.$ctx['caja']->ulid.'&q=bolsas')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $filtrado->ulid);
        $this->getJson('/api/v1/gastos?caja_sesion_id='.$ctx['caja']->ulid.'&filtro_fecha_desde=2026-02-01&filtro_fecha_hasta=2026-02-28')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $filtrado->ulid);
        $this->getJson('/api/v1/gastos?caja_sesion_id='.$ctx['caja']->ulid.'&filtro_monto_min=200')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $filtrado->ulid);
    }
}
