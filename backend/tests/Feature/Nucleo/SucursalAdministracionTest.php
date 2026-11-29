<?php

declare(strict_types=1);

namespace Tests\Feature\Nucleo;

use App\Modules\Inventario\Models\InventarioStock;
use App\Modules\Nucleo\Database\Seeders\NucleoRolesPermisosSeeder;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Terminal;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Services\FuenteConcesion;
use App\Modules\Nucleo\Services\FuenteConcesionLocal;
use App\Modules\Nucleo\Services\TenantContext;
use App\Modules\Tpv\Models\CajaSesion;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Support\PreparaNegocio;
use Tests\TestCase;

final class SucursalAdministracionTest extends TestCase
{
    use PreparaNegocio;
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(NucleoRolesPermisosSeeder::class);
        $this->app->bind(FuenteConcesion::class, FuenteConcesionLocal::class);
        config(['sanctum.stateful' => ['localhost:4200']]);
    }

    private function admin(array $features = ['tpv', 'catalogo', 'caja', 'administracion', 'multisucursal'], int $sucursales = 2): Usuario
    {
        app(TenantContext::class)->set(null);
        $admin = Usuario::factory()->admin()->create(['two_factor_confirmed_at' => now()]);
        config(['planes.concesiones.'.$admin->tenant_id => [
            'plan_codigo' => 'pro',
            'features' => $features,
            'cuotas' => ['terminales' => 5, 'sucursales' => $sucursales],
        ]]);

        return $admin;
    }

    private function como(Usuario $usuario)
    {
        return $this->actingAs($usuario)->withHeader('Referer', 'http://localhost:4200/');
    }

    public function test_pro_con_cuota_da_de_alta_la_segunda_sucursal_y_audita(): void
    {
        $admin = $this->admin();
        $respuesta = $this->como($admin)->postJson('/api/v1/sucursales', ['nombre' => 'Sucursal Norte', 'direccion' => 'Calle 1', 'telefono' => '555']);

        $respuesta->assertCreated()->assertJsonPath('data.nombre', 'Sucursal Norte');
        $this->assertDatabaseHas('sucursales', ['tenant_id' => $admin->tenant_id, 'nombre' => 'Sucursal Norte']);
        $this->assertDatabaseHas('auditoria', ['tabla_afectada' => 'sucursales', 'accion' => 'create']);
    }

    public function test_avanzado_no_puede_crear_sucursal(): void
    {
        $admin = $this->admin(['tpv', 'catalogo', 'caja', 'administracion'], 2);

        $this->como($admin)->postJson('/api/v1/sucursales', ['nombre' => 'No permitida'])
            ->assertForbidden()->assertJsonPath('error_code', 'feature_no_concedida');
    }

    public function test_pro_sin_cuota_responde_limite(): void
    {
        $admin = $this->admin(['tpv', 'catalogo', 'caja', 'administracion', 'multisucursal'], 1);

        $this->como($admin)->postJson('/api/v1/sucursales', ['nombre' => 'Sin cupo'])
            ->assertUnprocessable()->assertJsonPath('error_code', 'limite_plan_excedido');
    }

    public function test_nombre_duplicado_por_tenant_y_otro_tenant_lo_permite(): void
    {
        $admin = $this->admin();
        $this->como($admin)->postJson('/api/v1/sucursales', ['nombre' => 'Centro'])->assertCreated();
        $this->como($admin)->postJson('/api/v1/sucursales', ['nombre' => 'Centro'])->assertUnprocessable()->assertJsonValidationErrors('nombre');

        $otro = $this->admin();
        $this->como($otro)->postJson('/api/v1/sucursales', ['nombre' => 'Centro'])->assertCreated();
    }

    public function test_basico_edita_su_unica_sucursal_sin_feature(): void
    {
        $admin = Usuario::factory()->admin()->create(['two_factor_confirmed_at' => now()]);
        config(['planes.concesiones.'.$admin->tenant_id => [
            'plan_codigo' => 'basico',
            'features' => ['tpv', 'catalogo', 'caja', 'administracion'],
            'cuotas' => ['terminales' => 1, 'sucursales' => 1],
        ]]);

        $this->como($admin)->putJson('/api/v1/sucursales/'.$admin->sucursal_id, ['direccion' => 'Nueva dirección'])
            ->assertOk()->assertJsonPath('data.direccion', 'Nueva dirección');
    }

    public function test_no_puede_desactivar_la_ultima_sucursal_activa(): void
    {
        $admin = $this->admin();

        $this->como($admin)->patchJson('/api/v1/sucursales/'.$admin->sucursal_id.'/estado', ['activo' => false])
            ->assertUnprocessable()->assertJsonPath('error_code', 'sucursal_ultima_activa');
    }

    public function test_no_puede_desactivar_con_caja_abierta(): void
    {
        $admin = $this->admin();
        $sucursal = Sucursal::factory()->create(['tenant_id' => $admin->tenant_id, 'nombre' => 'Con caja']);
        $terminal = Terminal::factory()->create(['tenant_id' => $admin->tenant_id, 'sucursal_id' => $sucursal->id]);
        CajaSesion::factory()->create(['sucursal_id' => $sucursal->id, 'terminal_id' => $terminal->id, 'usuario_id' => $admin->id]);

        $this->como($admin)->patchJson('/api/v1/sucursales/'.$sucursal->id.'/estado', ['activo' => false])
            ->assertUnprocessable()->assertJsonPath('error_code', 'sucursal_con_caja_abierta');
    }

    public function test_no_puede_desactivar_con_usuarios_activos(): void
    {
        $admin = $this->admin();
        $sucursal = Sucursal::factory()->create(['tenant_id' => $admin->tenant_id, 'nombre' => 'Con usuarios']);
        Usuario::factory()->create(['tenant_id' => $admin->tenant_id, 'sucursal_id' => $sucursal->id, 'activo' => true]);

        $this->como($admin)->patchJson('/api/v1/sucursales/'.$sucursal->id.'/estado', ['activo' => false])
            ->assertUnprocessable()->assertJsonPath('error_code', 'sucursal_con_usuarios_activos');
    }

    public function test_reactivar_sin_cuota_responde_limite(): void
    {
        $admin = $this->admin(['tpv', 'catalogo', 'caja', 'administracion', 'multisucursal'], 1);
        $inactiva = Sucursal::factory()->create(['tenant_id' => $admin->tenant_id, 'nombre' => 'Inactiva', 'activo' => false]);

        $this->como($admin)->patchJson('/api/v1/sucursales/'.$inactiva->id.'/estado', ['activo' => true])
            ->assertUnprocessable()->assertJsonPath('error_code', 'limite_plan_excedido');
    }

    public function test_sin_permiso_no_puede_administrar_sucursales(): void
    {
        $vendedor = Usuario::factory()->create(['two_factor_confirmed_at' => now()]);

        $this->como($vendedor)->getJson('/api/v1/administracion/sucursales')->assertForbidden();
    }

    public function test_otro_tenant_no_ve_ni_edita_la_sucursal(): void
    {
        $admin = $this->admin();
        $ajeno = $this->admin();
        $sucursalAjena = Sucursal::factory()->create(['tenant_id' => $ajeno->tenant_id, 'nombre' => 'Ajena']);

        $this->como($admin)->getJson('/api/v1/sucursales/'.$sucursalAjena->id)->assertNotFound();
        $this->como($admin)->putJson('/api/v1/sucursales/'.$sucursalAjena->id, ['nombre' => 'Robada'])->assertNotFound();
    }

    public function test_direccion_y_telefono_se_guardan_al_crear_y_editar(): void
    {
        $admin = $this->admin();

        $this->como($admin)->postJson('/api/v1/sucursales', [
            'nombre' => 'Sucursal con datos',
            'direccion' => 'Calle Creación 123',
            'telefono' => '5551234567',
        ])->assertCreated()
            ->assertJsonPath('data.direccion', 'Calle Creación 123')
            ->assertJsonPath('data.telefono', '5551234567');

        $sucursal = Sucursal::sinTenant()->where('tenant_id', $admin->tenant_id)->where('nombre', 'Sucursal con datos')->firstOrFail();

        $this->como($admin)->putJson('/api/v1/sucursales/'.$sucursal->id, [
            'direccion' => 'Calle Edición 456',
            'telefono' => '5559876543',
        ])->assertOk()
            ->assertJsonPath('data.direccion', 'Calle Edición 456')
            ->assertJsonPath('data.telefono', '5559876543');

        $this->assertDatabaseHas('sucursales', [
            'id' => $sucursal->id,
            'direccion' => 'Calle Edición 456',
            'telefono' => '5559876543',
        ]);
    }

    public function test_venta_completa_en_una_sucursal_nueva(): void
    {
        $this->prepararNegocio(['sucursales.crear', 'ventas.crear', 'caja.abrir', 'caja.ver']);
        config(['planes.concesiones.'.$this->tenant->id => [
            'plan_codigo' => 'pro',
            'features' => ['tpv', 'catalogo', 'caja', 'multisucursal', 'clientes'],
            'cuotas' => ['terminales' => 5, 'sucursales' => 2],
        ]]);
        $this->actingAs($this->usuario);

        $nuevaId = $this->postJson('/api/v1/sucursales', ['nombre' => 'Sucursal venta'])->assertCreated()->json('data.id');
        $this->usuario->forceFill(['sucursal_id' => $nuevaId])->save();
        $terminal = Terminal::factory()->create(['tenant_id' => $this->tenant->id, 'sucursal_id' => $nuevaId]);
        $this->withSession(['auth.terminal_id' => $terminal->id])
            ->withHeader('Referer', 'http://localhost:4200/')
            ->withCredentials()
            ->withCookie(session()->getName(), session()->getId());
        $this->postJson('/api/v1/caja/abrir', ['monto_apertura' => 0])->assertCreated();

        InventarioStock::create([
            'sucursal_id' => $nuevaId,
            'variante_id' => $this->variante->id,
            'stock_actual' => 5,
            'stock_minimo' => 0,
        ]);

        $ventaUlid = $this->postJson('/api/v1/ventas', $this->payloadVenta())->assertCreated()->json('data.id');

        $this->assertDatabaseHas('ventas', ['ulid' => $ventaUlid, 'sucursal_id' => $nuevaId]);
        $this->assertDatabaseHas('folio_contadores', ['sucursal_id' => $nuevaId, 'tipo' => 'V']);
        $this->assertDatabaseHas('kardex', [
            'sucursal_id' => $nuevaId,
            'variante_id' => $this->variante->id,
            'tipo' => 'salida',
            'referencia_tabla' => 'ventas',
        ]);
    }
}
