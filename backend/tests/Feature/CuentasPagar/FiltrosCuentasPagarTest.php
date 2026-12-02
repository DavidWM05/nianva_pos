<?php

namespace Tests\Feature\CuentasPagar;

use App\Modules\CuentasPagar\Models\CuentaPagar;
use App\Modules\Inventario\Models\Compra;
use App\Modules\Inventario\Models\Proveedor;
use App\Modules\Nucleo\Models\Permiso;
use App\Modules\Nucleo\Models\Rol;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Tenant;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Services\TenantContext;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FiltrosCuentasPagarTest extends TestCase
{
    use RefreshDatabase;

    private function contexto(): array
    {
        $tenant = Tenant::factory()->create();
        app(TenantContext::class)->set($tenant);
        $sucursal = Sucursal::factory()->create(['tenant_id' => $tenant->id, 'nombre' => 'Centro']);
        $usuario = Usuario::factory()->create(['tenant_id' => $tenant->id, 'sucursal_id' => $sucursal->id]);
        $rol = Rol::factory()->create(['tenant_id' => $tenant->id]);
        $permiso = Permiso::firstOrCreate(['nombre' => 'cuentas_pagar.ver'], ['modulo' => 'cuentas_pagar', 'accion' => 'ver']);
        $rol->permisos()->attach($permiso->id);
        $usuario->roles()->attach($rol->id);
        $this->actingAs($usuario);

        return ['tenant' => $tenant, 'sucursal' => $sucursal, 'usuario' => $usuario];
    }

    private function proveedor(int $tenantId, array $atributos = []): Proveedor
    {
        return Proveedor::factory()->create(['tenant_id' => $tenantId, ...$atributos]);
    }

    private function cuenta(
        int $tenantId,
        int $sucursalId,
        int $usuarioId,
        Proveedor $proveedor,
        array $atributos = [],
    ): CuentaPagar {
        $folio = $atributos['folio'] ?? null;
        unset($atributos['folio']);

        $compra = Compra::factory()->create([
            'tenant_id' => $tenantId,
            'proveedor_id' => $proveedor->id,
            'sucursal_id' => $sucursalId,
            'usuario_id' => $usuarioId,
            'folio' => $folio,
            'total' => $atributos['monto_total'] ?? 100,
        ]);

        return CuentaPagar::factory()->create([
            'tenant_id' => $tenantId,
            'compra_id' => $compra->id,
            'proveedor_id' => $proveedor->id,
            ...$atributos,
        ]);
    }

    public function test_cuentas_pagar_filtra_q_estado_vencidas_fechas_saldo_y_conserva_historicos(): void
    {
        $ctx = $this->contexto();
        $token = 'CXP-H6C2';
        $proveedor = $this->proveedor($ctx['tenant']->id, ['razon_social' => 'Proveedor '.$token]);
        $proveedorB = $this->proveedor($ctx['tenant']->id, ['razon_social' => 'Otro proveedor']);

        $vencida = $this->cuenta($ctx['tenant']->id, $ctx['sucursal']->id, $ctx['usuario']->id, $proveedor, [
            'folio' => 'CO-'.$token,
            'estado' => 'pendiente',
            'monto_total' => 500,
            'saldo_pendiente' => 500,
            'fecha_vencimiento' => now()->subDays(2)->toDateString(),
        ]);
        $proxima = $this->cuenta($ctx['tenant']->id, $ctx['sucursal']->id, $ctx['usuario']->id, $proveedor, [
            'folio' => 'CO-PROXIMA',
            'estado' => 'pendiente',
            'monto_total' => 300,
            'saldo_pendiente' => 100,
            'fecha_vencimiento' => now()->addDays(3)->toDateString(),
        ]);
        $pagada = $this->cuenta($ctx['tenant']->id, $ctx['sucursal']->id, $ctx['usuario']->id, $proveedorB, [
            'folio' => 'CO-PAGADA',
            'estado' => 'pagada',
            'monto_total' => 200,
            'saldo_pendiente' => 0,
            'fecha_vencimiento' => now()->subDays(1)->toDateString(),
        ]);
        $anulada = $this->cuenta($ctx['tenant']->id, $ctx['sucursal']->id, $ctx['usuario']->id, $proveedorB, [
            'folio' => 'CO-ANULADA',
            'estado' => 'anulada',
            'monto_total' => 100,
            'saldo_pendiente' => 0,
            'fecha_vencimiento' => now()->addDays(10)->toDateString(),
        ]);

        $this->getJson('/api/v1/cuentas-pagar')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonMissing(['id' => $pagada->ulid])
            ->assertJsonMissing(['id' => $anulada->ulid])
            ->assertJsonPath('meta.filtros_aplicados.estado', 'pendiente');

        $this->getJson('/api/v1/cuentas-pagar?filtro_estado=')
            ->assertOk()
            ->assertJsonCount(4, 'data');

        $this->getJson('/api/v1/cuentas-pagar?q=CO-'.$token)
            ->assertOk()
            ->assertJsonPath('data.0.id', $vencida->ulid)
            ->assertJsonPath('meta.filtros_aplicados.q', 'CO-'.$token);

        $this->getJson('/api/v1/cuentas-pagar?q=Proveedor '.$token)
            ->assertOk()
            ->assertJsonCount(2, 'data');

        $this->getJson('/api/v1/cuentas-pagar?filtro_estado=pagada')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $pagada->ulid);

        $this->getJson('/api/v1/cuentas-pagar?vencidas=1')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $vencida->ulid)
            ->assertJsonPath('meta.filtros_aplicados.vencidas', true);

        $this->getJson('/api/v1/cuentas-pagar?filtro_fecha_vencimiento_desde='.now()->addDays(1)->toDateString().'&filtro_fecha_vencimiento_hasta='.now()->addDays(7)->toDateString())
            ->assertOk()
            ->assertJsonPath('data.0.id', $proxima->ulid);

        $this->getJson('/api/v1/cuentas-pagar?filtro_saldo_pendiente_min=200')
            ->assertOk()
            ->assertJsonPath('data.0.id', $vencida->ulid);

        $this->getJson('/api/v1/cuentas-pagar?filtro_proveedor_id='.$proveedor->id)
            ->assertOk()
            ->assertJsonCount(2, 'data');
        $this->getJson('/api/v1/cuentas-pagar?filtro_proveedor=Proveedor '.$token)
            ->assertOk()
            ->assertJsonCount(2, 'data');

        $this->getJson('/api/v1/cuentas-pagar?sort_field=saldo_pendiente&sort_order=desc')
            ->assertOk()
            ->assertJsonPath('data.0.id', $vencida->ulid);
    }

    public function test_cuentas_pagar_proveedor_ajeno_no_devuelve_filas(): void
    {
        $this->contexto();
        $otroTenant = Tenant::factory()->create();
        $proveedorAjeno = $this->proveedor($otroTenant->id, ['razon_social' => 'Proveedor ajeno CxP']);

        $this->getJson('/api/v1/cuentas-pagar?filtro_proveedor_id='.$proveedorAjeno->id)
            ->assertOk()
            ->assertJsonCount(0, 'data');

        $this->getJson('/api/v1/cuentas-pagar?filtro_proveedor_id=999999')
            ->assertOk()
            ->assertJsonCount(0, 'data');
    }
}
