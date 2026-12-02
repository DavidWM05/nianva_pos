<?php

namespace Tests\Feature\Devoluciones;

use App\Modules\Crm\Models\Cliente;
use App\Modules\Devoluciones\Models\Devolucion;
use App\Modules\Nucleo\Models\Permiso;
use App\Modules\Nucleo\Models\Rol;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Tenant;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Services\TenantContext;
use App\Modules\Tpv\Models\Venta;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FiltrosDevolucionesTest extends TestCase
{
    use RefreshDatabase;

    private function contexto(): array
    {
        $tenant = Tenant::factory()->create();
        app(TenantContext::class)->set($tenant);
        $sucursal = Sucursal::factory()->create(['tenant_id' => $tenant->id, 'nombre' => 'Centro']);
        $usuario = Usuario::factory()->create(['tenant_id' => $tenant->id, 'sucursal_id' => $sucursal->id]);
        $rol = Rol::factory()->create(['tenant_id' => $tenant->id]);
        foreach (['devoluciones.ver' => 'devoluciones', 'sucursales.todas' => 'sucursales'] as $nombre => $modulo) {
            $rol->permisos()->attach(Permiso::firstOrCreate(['nombre' => $nombre], ['modulo' => $modulo, 'accion' => 'ver'])->id);
        }
        $usuario->roles()->attach($rol->id);
        $this->actingAs($usuario);

        return ['tenant' => $tenant, 'sucursal' => $sucursal, 'usuario' => $usuario];
    }

    private function devolucion(int $tenantId, Sucursal $sucursal, int $usuarioId, array $atributos = []): Devolucion
    {
        $folio = $atributos['folio'] ?? null;
        $ventaFolio = $atributos['venta_folio'] ?? null;
        unset($atributos['folio'], $atributos['venta_folio']);
        $cliente = Cliente::factory()->create(['tenant_id' => $tenantId]);
        $venta = Venta::factory()->create([
            'tenant_id' => $tenantId,
            'sucursal_id' => $sucursal->id,
            'usuario_id' => $usuarioId,
            'cliente_id' => $cliente->id,
            'folio' => $ventaFolio,
        ]);
        $devolucion = Devolucion::factory()->create([
            'tenant_id' => $tenantId,
            'sucursal_id' => $sucursal->id,
            'usuario_id' => $usuarioId,
            'venta_id' => $venta->id,
            'folio' => $folio,
            ...$atributos,
        ]);
        if (isset($atributos['fecha'])) {
            $devolucion->forceFill(['fecha' => $atributos['fecha']])->save();
        }

        return $devolucion;
    }

    public function test_devoluciones_filtra_q_tipo_fecha_sucursal_y_conserva_historicos(): void
    {
        $ctx = $this->contexto();
        $token = 'DEV-H6C3';
        $otra = Sucursal::factory()->create(['tenant_id' => $ctx['tenant']->id, 'nombre' => 'Norte']);
        $primera = $this->devolucion($ctx['tenant']->id, $ctx['sucursal'], $ctx['usuario']->id, [
            'folio' => 'DEV-'.$token, 'venta_folio' => 'V-'.$token, 'tipo' => 'devolucion', 'fecha' => '2026-01-10 10:00:00',
        ]);
        $segunda = $this->devolucion($ctx['tenant']->id, $otra, $ctx['usuario']->id, [
            'folio' => 'DEV-CAMBIO', 'venta_folio' => 'V-CAMBIO', 'tipo' => 'cambio', 'fecha' => '2026-02-10 10:00:00',
        ]);

        $this->getJson('/api/v1/devoluciones')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.id', $segunda->ulid);

        $this->getJson('/api/v1/devoluciones?q=DEV-'.$token)
            ->assertOk()
            ->assertJsonPath('data.0.id', $primera->ulid);
        $this->getJson('/api/v1/devoluciones?q=V-'.$token)
            ->assertOk()
            ->assertJsonPath('data.0.id', $primera->ulid);
        $this->getJson('/api/v1/devoluciones?filtro_tipo=cambio')
            ->assertOk()
            ->assertJsonPath('data.0.id', $segunda->ulid);
        $this->getJson('/api/v1/devoluciones?filtro_fecha_desde=2026-02-01&filtro_fecha_hasta=2026-02-28')
            ->assertOk()
            ->assertJsonPath('data.0.id', $segunda->ulid);
        $this->getJson('/api/v1/devoluciones?filtro_sucursal_id='.$otra->id)
            ->assertOk()
            ->assertJsonPath('data.0.id', $segunda->ulid);
        $this->getJson('/api/v1/devoluciones?filtro_venta_id='.$primera->venta()->firstOrFail()->ulid)
            ->assertOk()
            ->assertJsonPath('data.0.id', $primera->ulid);
        $this->getJson('/api/v1/devoluciones?sort_field=diferencia&sort_order=asc')
            ->assertOk();
    }
}
