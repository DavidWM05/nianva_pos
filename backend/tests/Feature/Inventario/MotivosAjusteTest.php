<?php

declare(strict_types=1);

namespace Tests\Feature\Inventario;

use App\Aplicacion\Configuracion\AplicarPerfilGiro;
use App\Modules\Inventario\Database\Seeders\MotivosAjusteSeeder;
use App\Modules\Inventario\Models\InventarioStock;
use App\Modules\Inventario\Models\Kardex;
use App\Modules\Inventario\Models\MotivoAjuste;
use App\Modules\Inventario\Models\Producto;
use App\Modules\Inventario\Models\ProductoVariante;
use App\Modules\Nucleo\Models\Permiso;
use App\Modules\Nucleo\Models\Rol;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Tenant;
use App\Modules\Nucleo\Models\Usuario;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Illuminate\Testing\TestResponse;
use Tests\Support\PreparaArq04b;
use Tests\TestCase;

/** D7 (D28): catálogo de motivos de ajuste, su siembra y el movimiento manual con motivo. */
final class MotivosAjusteTest extends TestCase
{
    use PreparaArq04b, RefreshDatabase;

    private const BASE = ['Caducado', 'Consumo interno', 'Corrección', 'Dañado', 'Robo o extravío'];

    /**
     * @param  list<string>  $acciones
     * @return array{0: Usuario, 1: ProductoVariante, 2: Sucursal}
     */
    private function escenario(array $acciones = ['ver', 'crear', 'editar', 'eliminar']): array
    {
        $tenant = Tenant::factory()->create();
        $sucursal = Sucursal::factory()->for($tenant)->create();
        $usuario = Usuario::factory()->for($tenant)->for($sucursal)->create();
        $rol = Rol::factory()->for($tenant)->create();
        foreach ($acciones as $accion) {
            $rol->permisos()->attach(Permiso::firstOrCreate(
                ['nombre' => 'inventario.'.$accion],
                ['modulo' => 'inventario', 'accion' => $accion],
            ));
        }
        $usuario->roles()->attach($rol);
        $producto = Producto::factory()->for($tenant)->create(['maneja_lotes' => false]);
        $variante = ProductoVariante::factory()->for($producto)->create();
        InventarioStock::factory()->create([
            'sucursal_id' => $sucursal->id, 'variante_id' => $variante->id, 'stock_actual' => 10,
        ]);

        return [$usuario, $variante, $sucursal];
    }

    /** @param array<string, mixed> $datos */
    private function mover(array $datos): TestResponse
    {
        return $this->postJson('/api/v1/inventario/movimientos', $datos, ['Idempotency-Key' => (string) Str::ulid()]);
    }

    public function test_el_movimiento_con_un_motivo_del_catalogo_deriva_el_motivo_y_guarda_su_nombre(): void
    {
        [$usuario, $variante] = $this->escenario();
        $motivo = MotivoAjuste::factory()->create(['tenant_id' => $usuario->tenant_id, 'nombre' => 'Caducado', 'tipo' => 'merma']);

        $this->actingAs($usuario);
        $this->mover(['variante_id' => $variante->id, 'tipo' => 'salida', 'cantidad' => 2, 'motivo_ajuste_id' => $motivo->id])
            ->assertCreated();

        $kardex = Kardex::query()->where('variante_id', $variante->id)->latest('id')->firstOrFail();
        $this->assertSame('merma', $kardex->motivo);
        $this->assertSame('Caducado', $kardex->motivo_detalle);
    }

    public function test_el_nombre_queda_como_foto_aunque_el_motivo_cambie_despues(): void
    {
        [$usuario, $variante] = $this->escenario();
        $motivo = MotivoAjuste::factory()->create(['tenant_id' => $usuario->tenant_id, 'nombre' => 'Corrección', 'tipo' => 'ajuste']);

        $this->actingAs($usuario);
        $this->mover(['variante_id' => $variante->id, 'tipo' => 'entrada', 'cantidad' => 1, 'motivo_ajuste_id' => $motivo->id])
            ->assertCreated();
        $this->putJson("/api/v1/inventario/motivos-ajuste/{$motivo->id}", ['nombre' => 'Corrección de captura', 'tipo' => 'ajuste'])
            ->assertOk();

        $this->getJson("/api/v1/producto-variantes/{$variante->id}/kardex")
            ->assertOk()
            ->assertJsonPath('data.0.motivo', 'ajuste')
            ->assertJsonPath('data.0.motivo_detalle', 'Corrección');
    }

    public function test_rechaza_un_motivo_inactivo(): void
    {
        [$usuario, $variante] = $this->escenario();
        $motivo = MotivoAjuste::factory()->create(['tenant_id' => $usuario->tenant_id, 'activo' => false]);

        $this->actingAs($usuario);
        $this->mover(['variante_id' => $variante->id, 'tipo' => 'salida', 'cantidad' => 1, 'motivo_ajuste_id' => $motivo->id])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('motivo_ajuste_id');
    }

    public function test_rechaza_un_motivo_de_otro_tenant(): void
    {
        [$usuario, $variante] = $this->escenario();
        $ajeno = MotivoAjuste::factory()->create(['tenant_id' => Tenant::factory()->create()->id]);

        $this->actingAs($usuario);
        $this->mover(['variante_id' => $variante->id, 'tipo' => 'salida', 'cantidad' => 1, 'motivo_ajuste_id' => $ajeno->id])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('motivo_ajuste_id');
    }

    public function test_exige_un_motivo_y_no_acepta_los_dos_a_la_vez(): void
    {
        [$usuario, $variante] = $this->escenario();
        $motivo = MotivoAjuste::factory()->create(['tenant_id' => $usuario->tenant_id]);

        $this->actingAs($usuario);
        $this->mover(['variante_id' => $variante->id, 'tipo' => 'salida', 'cantidad' => 1])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['motivo_ajuste_id']);
        $this->mover(['variante_id' => $variante->id, 'tipo' => 'salida', 'cantidad' => 1, 'motivo' => 'merma', 'motivo_ajuste_id' => $motivo->id])
            ->assertUnprocessable();
    }

    public function test_el_crud_lista_solo_los_del_tenant_y_desactiva(): void
    {
        [$usuario] = $this->escenario();
        MotivoAjuste::factory()->create(['tenant_id' => Tenant::factory()->create()->id, 'nombre' => 'Ajeno']);

        $this->actingAs($usuario);
        $id = $this->postJson('/api/v1/inventario/motivos-ajuste', ['nombre' => 'Muestra gratis', 'tipo' => 'merma'])
            ->assertCreated()
            ->assertJsonPath('data.tipo', 'merma')
            ->assertJsonPath('data.activo', true)
            ->json('data.id');

        $this->getJson('/api/v1/inventario/motivos-ajuste')
            ->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.nombre', 'Muestra gratis');
        $this->getJson("/api/v1/inventario/motivos-ajuste/{$id}")
            ->assertOk()
            ->assertJsonPath('meta.permisos.editar', true);
        $this->patchJson("/api/v1/inventario/motivos-ajuste/{$id}/desactivar")
            ->assertOk()
            ->assertJsonPath('data.activo', false);
        $this->postJson('/api/v1/inventario/motivos-ajuste', ['nombre' => 'Otro', 'tipo' => 'robo'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('tipo');
    }

    public function test_no_admite_dos_motivos_con_el_mismo_nombre_en_el_tenant(): void
    {
        [$usuario] = $this->escenario();
        MotivoAjuste::factory()->create(['tenant_id' => $usuario->tenant_id, 'nombre' => 'Dañado']);

        $this->actingAs($usuario);
        $this->postJson('/api/v1/inventario/motivos-ajuste', ['nombre' => 'Dañado', 'tipo' => 'merma'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('nombre');
    }

    public function test_la_siembra_base_crea_los_cinco_motivos_sin_duplicar(): void
    {
        $tenant = Tenant::factory()->create();

        $this->seed(MotivosAjusteSeeder::class);
        $this->seed(MotivosAjusteSeeder::class);

        $nombres = MotivoAjuste::sinTenant()->where('tenant_id', $tenant->id)->orderBy('nombre')->pluck('nombre')->all();
        $this->assertSame(self::BASE, $nombres);
    }

    public function test_aplicar_el_perfil_de_giro_siembra_los_motivos_sin_duplicar(): void
    {
        $tenant = Tenant::factory()->create();
        MotivoAjuste::factory()->create(['tenant_id' => $tenant->id, 'nombre' => 'Dañado', 'tipo' => 'merma']);

        app(AplicarPerfilGiro::class)->ejecutar($tenant->id, 'ferreteria');
        app(AplicarPerfilGiro::class)->ejecutar($tenant->id, 'ferreteria');

        $motivos = MotivoAjuste::sinTenant()->where('tenant_id', $tenant->id)->orderBy('nombre')->get(['nombre', 'tipo']);
        $this->assertSame(self::BASE, $motivos->pluck('nombre')->all());
        $this->assertSame(
            ['Caducado' => 'merma', 'Consumo interno' => 'merma', 'Corrección' => 'ajuste', 'Dañado' => 'merma', 'Robo o extravío' => 'merma'],
            $motivos->pluck('tipo', 'nombre')->all(),
        );
    }

    public function test_sin_permiso_de_edicion_no_crea_edita_ni_desactiva(): void
    {
        [$usuario] = $this->escenario(['ver', 'crear', 'eliminar']);
        $motivo = MotivoAjuste::factory()->create(['tenant_id' => $usuario->tenant_id]);

        $this->actingAs($usuario);
        $this->postJson('/api/v1/inventario/motivos-ajuste', ['nombre' => 'Nuevo', 'tipo' => 'merma'])->assertForbidden();
        $this->putJson("/api/v1/inventario/motivos-ajuste/{$motivo->id}", ['nombre' => 'Otro', 'tipo' => 'merma'])->assertForbidden();
        $this->patchJson("/api/v1/inventario/motivos-ajuste/{$motivo->id}/desactivar")->assertForbidden();
        $this->getJson('/api/v1/inventario/motivos-ajuste')
            ->assertOk()
            ->assertJsonPath('meta.permisos', ['crear' => false, 'editar' => false, 'eliminar' => false]);
    }

    public function test_el_permiso_de_edicion_basta_para_crear_editar_y_desactivar(): void
    {
        [$usuario] = $this->escenario(['ver', 'editar']);

        $this->actingAs($usuario);
        $id = $this->postJson('/api/v1/inventario/motivos-ajuste', ['nombre' => 'Nuevo', 'tipo' => 'merma'])
            ->assertCreated()
            ->json('data.id');
        $this->putJson("/api/v1/inventario/motivos-ajuste/{$id}", ['nombre' => 'Nuevo nombre', 'tipo' => 'ajuste'])->assertOk();
        $this->patchJson("/api/v1/inventario/motivos-ajuste/{$id}/desactivar")->assertOk();
        $this->getJson("/api/v1/inventario/motivos-ajuste/{$id}")
            ->assertOk()
            ->assertJsonPath('meta.permisos', ['crear' => true, 'editar' => true, 'eliminar' => true]);
    }

    public function test_reactiva_un_motivo_inactivo_con_el_permiso_de_edicion(): void
    {
        [$usuario] = $this->escenario(['ver', 'editar']);
        $motivo = MotivoAjuste::factory()->create(['tenant_id' => $usuario->tenant_id, 'nombre' => 'Caducado', 'tipo' => 'merma', 'activo' => false]);

        $this->actingAs($usuario);
        $this->putJson("/api/v1/inventario/motivos-ajuste/{$motivo->id}", ['nombre' => 'Caducado', 'tipo' => 'merma', 'activo' => true])
            ->assertOk()
            ->assertJsonPath('data.activo', true);
        // Sin el campo, editar no cambia el estado.
        $this->putJson("/api/v1/inventario/motivos-ajuste/{$motivo->id}", ['nombre' => 'Caducado', 'tipo' => 'ajuste'])
            ->assertOk()
            ->assertJsonPath('data.activo', true);
        $this->getJson('/api/v1/inventario/motivos-ajuste?solo_activos=1')->assertOk()->assertJsonPath('data.0.nombre', 'Caducado');
    }

    public function test_sin_permiso_de_edicion_no_reactiva(): void
    {
        [$usuario] = $this->escenario(['ver', 'crear', 'eliminar']);
        $motivo = MotivoAjuste::factory()->create(['tenant_id' => $usuario->tenant_id, 'nombre' => 'Caducado', 'tipo' => 'merma', 'activo' => false]);

        $this->actingAs($usuario);
        $this->putJson("/api/v1/inventario/motivos-ajuste/{$motivo->id}", ['nombre' => 'Caducado', 'tipo' => 'merma', 'activo' => true])
            ->assertForbidden();
        $this->assertFalse((bool) $motivo->refresh()->getAttribute('activo'));
    }
}
