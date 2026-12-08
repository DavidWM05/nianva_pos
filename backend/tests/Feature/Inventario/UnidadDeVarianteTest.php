<?php

declare(strict_types=1);

namespace Tests\Feature\Inventario;

use App\Modules\Configuracion\Models\ConfiguracionTenant;
use App\Modules\Inventario\Models\Kardex;
use App\Modules\Inventario\Models\ProductoVariante;
use App\Modules\Nucleo\Models\Tenant;
use App\Modules\UnidadesMedida\Models\UnidadMedida;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Tests\Support\PreparaNegocio;
use Tests\TestCase;

/**
 * D5: la unidad de una variante se elige en la pantalla, la API y el alta rápida. La regla de
 * cantidades sale de su tipo (es_granel). Con movimientos en el kardex no se cambia, porque
 * cambiaría el significado de su existencia.
 */
final class UnidadDeVarianteTest extends TestCase
{
    use PreparaNegocio;
    use RefreshDatabase;

    private UnidadMedida $kilo;

    /** La variante de prepararNegocio ya tiene movimientos; esta no. */
    private ProductoVariante $sinMovimientos;

    protected function setUp(): void
    {
        parent::setUp();
        $this->prepararNegocio(['inventario.ver', 'inventario.crear', 'inventario.editar']);
        $this->actingAs($this->usuario);
        $this->kilo = UnidadMedida::create(['tenant_id' => $this->tenant->id, 'nombre' => 'Kilogramo prueba', 'abreviatura' => 'kgp', 'tipo' => 'fraccionario', 'activo' => true]);
        $this->sinMovimientos = ProductoVariante::create(['producto_id' => $this->producto->id]);
    }

    public function test_la_variante_nueva_guarda_su_unidad_y_queda_a_granel(): void
    {
        $id = $this->postJson("/api/v1/productos/{$this->producto->id}/variantes", ['unidad_medida_id' => $this->kilo->id])
            ->assertCreated()
            ->assertJsonPath('data.unidad_medida_id', $this->kilo->id)
            ->json('data.id');

        $this->assertDatabaseHas('producto_variantes', ['id' => $id, 'unidad_medida_id' => $this->kilo->id, 'es_granel' => true]);
    }

    public function test_cambia_la_unidad_de_una_variante_sin_movimientos(): void
    {
        $this->putJson("/api/v1/producto-variantes/{$this->sinMovimientos->id}", ['unidad_medida_id' => $this->kilo->id])
            ->assertOk()
            ->assertJsonPath('data.unidad_medida_id', $this->kilo->id);
        $this->assertTrue((bool) $this->sinMovimientos->refresh()->getAttribute('es_granel'));

        // Sin el campo, editar otra cosa conserva la unidad.
        $this->putJson("/api/v1/producto-variantes/{$this->sinMovimientos->id}", ['plu' => '77'])
            ->assertOk()
            ->assertJsonPath('data.unidad_medida_id', $this->kilo->id);

        // null vuelve a pieza.
        $this->putJson("/api/v1/producto-variantes/{$this->sinMovimientos->id}", ['unidad_medida_id' => null])
            ->assertOk()
            ->assertJsonPath('data.unidad_medida_id', null);
        $this->assertFalse((bool) $this->sinMovimientos->refresh()->getAttribute('es_granel'));
    }

    public function test_acepta_una_unidad_global_y_rechaza_la_inactiva_y_la_de_otro_tenant(): void
    {
        $global = UnidadMedida::factory()->global()->create(['tipo' => 'fraccionario', 'activo' => true]);
        $inactiva = UnidadMedida::create(['tenant_id' => $this->tenant->id, 'nombre' => 'Vieja', 'abreviatura' => 'vie', 'tipo' => 'entero', 'activo' => false]);
        $ajena = UnidadMedida::factory()->create(['tenant_id' => Tenant::factory()->create()->id]);

        $this->putJson("/api/v1/producto-variantes/{$this->sinMovimientos->id}", ['unidad_medida_id' => $global->id])->assertOk();
        foreach ([$inactiva->id, $ajena->id] as $unidad) {
            $this->putJson("/api/v1/producto-variantes/{$this->sinMovimientos->id}", ['unidad_medida_id' => $unidad])
                ->assertUnprocessable()
                ->assertJsonValidationErrors('unidad_medida_id');
        }
    }

    public function test_con_movimientos_en_el_kardex_no_cambia_la_unidad(): void
    {
        Kardex::factory()->create(['variante_id' => $this->variante->id, 'sucursal_id' => $this->sucursal->id, 'usuario_id' => $this->usuario->id]);

        $this->putJson("/api/v1/producto-variantes/{$this->variante->id}", ['unidad_medida_id' => $this->kilo->id])
            ->assertUnprocessable()
            ->assertJsonPath('error_code', 'unidad_variante_con_movimientos')
            ->assertJsonPath('variante_id', $this->variante->id);
        $this->assertNull($this->variante->refresh()->getAttribute('unidad_medida_id'));

        // Mandar la misma unidad que ya tiene no es un cambio.
        $this->putJson("/api/v1/producto-variantes/{$this->variante->id}", ['unidad_medida_id' => null, 'plu' => '78'])->assertOk();
    }

    public function test_el_alta_rapida_deja_elegir_la_unidad(): void
    {
        $this->postJson('/api/v1/productos/rapido', [
            'nombre' => 'Queso Oaxaca', 'tipo' => 'inventariable', 'precio_venta' => '180', 'precio_compra' => '120',
            'codigo_barras' => 'QUESO-KG', 'unidad_medida_id' => $this->kilo->id,
        ], ['Idempotency-Key' => (string) Str::ulid()])->assertCreated();

        $this->assertDatabaseHas('producto_variantes', ['codigo_barras' => 'QUESO-KG', 'unidad_medida_id' => $this->kilo->id, 'es_granel' => true]);
    }

    public function test_la_importacion_no_cambia_la_unidad_de_una_variante_con_movimientos(): void
    {
        Storage::fake('local');
        $this->variante->update(['codigo_barras' => 'CON-MOV']);
        Kardex::factory()->create(['variante_id' => $this->variante->id, 'sucursal_id' => $this->sucursal->id, 'usuario_id' => $this->usuario->id]);
        $nombre = (string) $this->producto->getAttribute('nombre');

        $this->post('/api/v1/productos/importacion', [
            'modo' => 'actualizar',
            'archivo' => UploadedFile::fake()->createWithContent('catalogo.csv', "nombre,codigo_barras,unidad\n{$nombre},CON-MOV,Kilogramo prueba\n"),
        ], ['Accept' => 'application/json'])
            ->assertCreated()
            ->assertJsonPath('data.errores.0.columna', 'unidad');
    }

    public function test_la_configuracion_publica_da_la_unidad_del_perfil_o_pieza(): void
    {
        $this->getJson('/api/v1/configuracion/publica?inventario=1')->assertOk()->assertJsonPath('unidad_por_defecto', 'pz');

        ConfiguracionTenant::query()->updateOrCreate(['tenant_id' => $this->tenant->id], ['perfil_giro' => 'carniceria']);
        $this->getJson('/api/v1/configuracion/publica?inventario=1')->assertOk()->assertJsonPath('unidad_por_defecto', 'kg');
    }

    public function test_el_listado_del_producto_publica_la_unidad_de_cada_variante(): void
    {
        ProductoVariante::query()->whereKey($this->variante->id)->update(['unidad_medida_id' => $this->kilo->id]);

        $this->getJson("/api/v1/productos/{$this->producto->id}")
            ->assertOk()
            ->assertJsonPath('data.variantes.0.unidad_medida_id', $this->kilo->id);
    }
}
