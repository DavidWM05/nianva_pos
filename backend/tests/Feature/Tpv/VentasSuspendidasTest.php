<?php

declare(strict_types=1);

namespace Tests\Feature\Tpv;

use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Usuario;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\Support\PreparaNegocio;
use Tests\TestCase;

class VentasSuspendidasTest extends TestCase
{
    use PreparaNegocio;
    use RefreshDatabase;

    private const RUTA = '/api/v1/ventas/suspendidas';

    protected function setUp(): void
    {
        parent::setUp();
        $this->prepararNegocio(['ventas.crear', 'ventas.suspender', 'caja.ver']);
        $this->actingAs($this->usuario);
        $this->seleccionarTerminalDeCaja();
    }

    /** @return array<string, mixed> */
    private function datos(): array
    {
        return [
            'cliente_id' => $this->cliente->ulid,
            'etiqueta' => 'Mostrador',
            'items' => [['variante_id' => $this->variante->id, 'cantidad' => 1]],
        ];
    }

    private function suspender(): string
    {
        return (string) $this->postJson(self::RUTA, $this->datos())
            ->assertCreated()->json('data.id');
    }

    public function test_suspende_lista_detalla_y_descarta_sin_registrar_una_venta(): void
    {
        $ventasPrevias = DB::table('ventas')->count();
        $id = $this->suspender();

        $this->getJson(self::RUTA)->assertOk()->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $id);
        $this->getJson(self::RUTA.'/'.$id)->assertOk()
            ->assertJsonPath('data.etiqueta', 'Mostrador')
            ->assertJsonPath('data.items.0.variante_id', $this->variante->id)
            ->assertJsonMissingPath('data.items.0.precio_unitario');
        $this->assertDatabaseCount('ventas', $ventasPrevias);
        $this->assertDatabaseHas('inventario_stock', ['variante_id' => $this->variante->id, 'stock_actual' => 50]);
        $this->deleteJson(self::RUTA.'/'.$id)->assertNoContent();
        $this->getJson(self::RUTA.'/'.$id)->assertNotFound();
    }

    public function test_exige_permiso_y_no_expone_suspendidas_de_otra_sucursal_o_tenant(): void
    {
        $id = $this->suspender();
        $this->withHeader('Referer', '');
        $rol = $this->usuario->roles()->firstOrFail();
        $sinPermiso = Usuario::factory()->create(['tenant_id' => $this->tenant->id, 'sucursal_id' => $this->sucursal->id]);
        $this->actingAs($sinPermiso, 'sanctum')->postJson(self::RUTA, $this->datos())->assertForbidden();

        $sucursal = Sucursal::factory()->create(['tenant_id' => $this->tenant->id]);
        $otroCajero = Usuario::factory()->create(['tenant_id' => $this->tenant->id, 'sucursal_id' => $sucursal->id]);
        $otroCajero->roles()->attach($rol);
        $this->actingAs($otroCajero, 'sanctum')->getJson(self::RUTA.'/'.$id)->assertNotFound();
        $this->deleteJson(self::RUTA.'/'.$id)->assertNotFound();
        $this->getJson(self::RUTA)->assertOk()->assertJsonCount(0, 'data');

        $this->usuarioB->roles()->attach($rol);
        $this->actingAs($this->usuarioB, 'sanctum')->getJson(self::RUTA.'/'.$id)->assertNotFound();
    }

    public function test_limita_a_veinte_suspendidas_y_permite_otra_tras_descartar(): void
    {
        $primera = $this->suspender();
        for ($i = 1; $i < 20; $i++) {
            $this->suspender();
        }

        $this->postJson(self::RUTA, $this->datos())
            ->assertUnprocessable()->assertJsonPath('error_code', 'ventas_suspendidas_tope');
        $this->deleteJson(self::RUTA.'/'.$primera)->assertNoContent();
        $this->suspender();
    }

    public function test_un_cobro_fallido_conserva_la_suspendida_y_solo_se_puede_cobrar_una_vez(): void
    {
        $ventasPrevias = DB::table('ventas')->count();
        $id = $this->suspender();
        $venta = [
            'venta_suspendida_id' => $id,
            'cliente_id' => $this->cliente->ulid,
            'items' => $this->datos()['items'],
            'pagos' => [['metodo_pago_id' => $this->metodoPago->id, 'monto' => 10]],
        ];
        $this->postJson('/api/v1/ventas', $venta)
            ->assertUnprocessable()->assertJsonPath('error_code', 'pago_no_cuadra');
        $this->getJson(self::RUTA.'/'.$id)->assertOk();

        $venta['pagos'][0]['monto'] = 100;
        $this->postJson('/api/v1/ventas', $venta)->assertCreated();
        $this->getJson(self::RUTA.'/'.$id)->assertNotFound();
        $this->postJson('/api/v1/ventas', $venta)
            ->assertUnprocessable()->assertJsonPath('error_code', 'venta_suspendida_no_disponible');
        $this->assertDatabaseCount('ventas', $ventasPrevias + 1);
    }

    public function test_caja_actual_informa_las_suspendidas_de_la_terminal(): void
    {
        $this->suspender();

        $this->getJson('/api/v1/caja/actual')->assertOk()
            ->assertJsonPath('meta.suspendidas_terminal', 1);
    }
}
