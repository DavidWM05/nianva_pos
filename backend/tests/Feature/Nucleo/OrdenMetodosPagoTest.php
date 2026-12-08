<?php

declare(strict_types=1);

namespace Tests\Feature\Nucleo;

use App\Modules\Nucleo\Database\Seeders\NucleoRolesPermisosSeeder;
use App\Modules\Nucleo\Models\MetodoPago;
use App\Modules\Nucleo\Models\OrdenMetodoPago;
use App\Modules\Nucleo\Models\Tenant;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Support\MetodoEfectivo;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

/**
 * D27: cada negocio ordena sus métodos de cobro, también los globales. El orden vive en
 * metodos_pago_orden (por tenant), no en metodos_pago: los globales los comparten todos.
 * Sin filas, el orden de hoy (por nombre); con filas, los que no tienen fila van al final,
 * por nombre.
 */
final class OrdenMetodosPagoTest extends TestCase
{
    use RefreshDatabase;

    private function admin(): Usuario
    {
        $this->seed(NucleoRolesPermisosSeeder::class);
        $admin = $this->adminConDosFactores();
        $this->actingAs($admin);

        return $admin;
    }

    /** @param array<string, mixed> $atributos */
    private function adminConDosFactores(array $atributos = []): Usuario
    {
        $admin = Usuario::factory()->admin()->create($atributos);
        $admin->forceFill(['two_factor_confirmed_at' => now()])->save();

        return $admin;
    }

    /** @return list<string> */
    private function nombresActivos(): array
    {
        return array_column($this->getJson('/api/v1/metodos-pago?solo_activos=1')->assertOk()->json('data'), 'nombre');
    }

    /** @param list<int> $ids */
    private function ordenar(array $ids): TestResponse
    {
        return $this->putJson('/api/v1/metodos-pago/orden', ['metodos' => $ids]);
    }

    public function test_el_negocio_ordena_sus_metodos_y_los_globales_y_el_cobro_los_lista_asi(): void
    {
        $admin = $this->admin();
        $tarjeta = MetodoPago::factory()->global()->create(['nombre' => 'Tarjeta', 'tipo' => 'tarjeta']);
        $vales = MetodoPago::factory()->create(['tenant_id' => $admin->tenant_id, 'nombre' => 'Vales', 'tipo' => 'otro']);

        $this->assertSame(['Efectivo', 'Tarjeta', 'Vales'], $this->nombresActivos());

        $this->ordenar([$vales->id, MetodoEfectivo::id(), $tarjeta->id])->assertOk()
            ->assertJsonPath('data.0.nombre', 'Vales')
            ->assertJsonPath('data.2.nombre', 'Tarjeta');
        $this->assertSame(['Vales', 'Efectivo', 'Tarjeta'], $this->nombresActivos());
        // Los globales no se tocan: el orden es del negocio.
        $this->assertSame(3, OrdenMetodoPago::query()->where('tenant_id', $admin->tenant_id)->count());
    }

    public function test_los_que_no_tienen_fila_van_al_final_por_nombre(): void
    {
        $admin = $this->admin();
        MetodoPago::factory()->global()->create(['nombre' => 'Tarjeta', 'tipo' => 'tarjeta']);
        MetodoPago::factory()->create(['tenant_id' => $admin->tenant_id, 'nombre' => 'Bonos', 'tipo' => 'otro']);
        $vales = MetodoPago::factory()->create(['tenant_id' => $admin->tenant_id, 'nombre' => 'Vales', 'tipo' => 'otro']);

        $this->ordenar([$vales->id])->assertOk();

        $this->assertSame(['Vales', 'Bonos', 'Efectivo', 'Tarjeta'], $this->nombresActivos());
    }

    public function test_reordenar_reemplaza_el_orden_anterior(): void
    {
        $admin = $this->admin();
        $vales = MetodoPago::factory()->create(['tenant_id' => $admin->tenant_id, 'nombre' => 'Vales', 'tipo' => 'otro']);

        $this->ordenar([$vales->id, MetodoEfectivo::id()])->assertOk();
        $this->ordenar([MetodoEfectivo::id()])->assertOk();

        $this->assertSame(['Efectivo', 'Vales'], $this->nombresActivos());
        $this->assertSame([MetodoEfectivo::id()], OrdenMetodoPago::query()->pluck('metodo_pago_id')->all());
    }

    public function test_el_orden_de_un_negocio_no_cambia_el_de_otro(): void
    {
        $admin = $this->admin();
        $tarjeta = MetodoPago::factory()->global()->create(['nombre' => 'Tarjeta', 'tipo' => 'tarjeta']);
        $this->ordenar([$tarjeta->id, MetodoEfectivo::id()])->assertOk();
        $this->assertSame(['Tarjeta', 'Efectivo'], $this->nombresActivos());

        $otro = $this->adminConDosFactores(['tenant_id' => Tenant::factory()->create()->id]);
        $this->assertNotSame($admin->tenant_id, $otro->tenant_id);
        $this->actingAs($otro);

        $this->assertSame(['Efectivo', 'Tarjeta'], $this->nombresActivos());
    }

    public function test_rechaza_metodos_de_otro_negocio_repetidos_o_una_lista_vacia(): void
    {
        $admin = $this->admin();
        $ajeno = MetodoPago::factory()->create(['tenant_id' => Tenant::factory()->create()->id, 'nombre' => 'Ajeno', 'tipo' => 'otro']);
        $this->assertNotSame($admin->tenant_id, $ajeno->tenant_id);

        $this->ordenar([$ajeno->id])->assertUnprocessable()->assertJsonValidationErrors('metodos.0');
        $this->ordenar([MetodoEfectivo::id(), MetodoEfectivo::id()])->assertUnprocessable()->assertJsonValidationErrors('metodos.0');
        $this->ordenar([])->assertUnprocessable()->assertJsonValidationErrors('metodos');
        $this->assertSame(0, OrdenMetodoPago::query()->count());
    }

    public function test_ordenar_pide_metodos_pago_editar(): void
    {
        $this->seed(NucleoRolesPermisosSeeder::class);
        $this->actingAs(Usuario::factory()->vendedor()->create());

        $this->ordenar([MetodoEfectivo::id()])->assertForbidden();
    }
}
