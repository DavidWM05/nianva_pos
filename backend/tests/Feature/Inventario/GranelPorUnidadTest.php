<?php

declare(strict_types=1);

namespace Tests\Feature\Inventario;

use App\Modules\Apartados\Models\Apartado;
use App\Modules\Apartados\Models\ApartadoDetalle;
use App\Modules\Inventario\Models\Producto;
use App\Modules\Inventario\Models\ProductoVariante;
use App\Modules\Tpv\Models\VentaSuspendida;
use App\Modules\Tpv\Models\VentaSuspendidaLinea;
use App\Modules\UnidadesMedida\Models\UnidadMedida;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Tests\Support\PreparaNegocio;
use Tests\TestCase;

/**
 * D5 (hueco previo en master que destapó el e2e de báscula): una variante acepta cantidades con
 * decimales si su unidad de medida es fraccionaria. es_granel se conserva como dato derivado del
 * tipo de la unidad y se sincroniza al guardar la variante, al importar y al cambiar el tipo de
 * la unidad.
 */
final class GranelPorUnidadTest extends TestCase
{
    use PreparaNegocio;
    use RefreshDatabase;

    private UnidadMedida $kilo;

    private UnidadMedida $pieza;

    protected function setUp(): void
    {
        parent::setUp();
        $this->prepararNegocio(['ventas.crear', 'inventario.crear', 'inventario.editar']);
        $this->actingAs($this->usuario);
        $this->kilo = UnidadMedida::create(['tenant_id' => $this->usuario->getAttribute('tenant_id'), 'nombre' => 'Kilogramo prueba', 'abreviatura' => 'kgp', 'tipo' => 'fraccionario', 'activo' => true]);
        $this->pieza = UnidadMedida::create(['tenant_id' => $this->usuario->getAttribute('tenant_id'), 'nombre' => 'Pieza prueba', 'abreviatura' => 'pzp', 'tipo' => 'entero', 'activo' => true]);
    }

    public function test_una_variante_en_kg_acepta_decimales_y_una_en_pieza_no(): void
    {
        $enKilo = $this->variante($this->kilo);
        $enPieza = $this->variante($this->pieza);

        $this->postJson('/api/v1/ventas/cotizar', ['items' => [['variante_id' => $enKilo->id, 'cantidad' => '1.250']]])->assertOk();
        $this->postJson('/api/v1/ventas/cotizar', ['items' => [['variante_id' => $enPieza->id, 'cantidad' => '1.250']]])
            ->assertUnprocessable()->assertJsonValidationErrors('items.0.cantidad');
    }

    public function test_al_cambiar_la_unidad_de_la_variante_cambia_es_granel(): void
    {
        $variante = $this->variante($this->pieza);
        $this->assertFalse((bool) $variante->refresh()->getAttribute('es_granel'));

        // La API de la variante no expone la unidad; la cambian la importación y los seeders, que guardan el modelo.
        $variante->update(['unidad_medida_id' => $this->kilo->id]);
        $this->assertTrue((bool) $variante->refresh()->getAttribute('es_granel'));

        $variante->update(['unidad_medida_id' => $this->pieza->id]);
        $this->assertFalse((bool) $variante->refresh()->getAttribute('es_granel'));

        $variante->update(['unidad_medida_id' => null]);
        $this->assertFalse((bool) $variante->refresh()->getAttribute('es_granel'));
    }

    public function test_la_importacion_deja_a_granel_la_variante_en_unidad_fraccionaria(): void
    {
        Storage::fake('local');
        $csv = "nombre,precio_venta,costo,codigo_barras,unidad\nQueso a granel,150,90,GRANEL-01,Kilogramo prueba\n";

        $id = $this->post('/api/v1/productos/importacion', [
            'modo' => 'crear',
            'archivo' => UploadedFile::fake()->createWithContent('catalogo.csv', $csv),
        ], ['Accept' => 'application/json'])->assertCreated()->assertJsonCount(0, 'data.errores')->json('data.id');
        $this->postJson('/api/v1/productos/importacion/'.$id.'/aplicar')->assertOk();

        $this->assertDatabaseHas('producto_variantes', ['codigo_barras' => 'GRANEL-01', 'es_granel' => true]);
    }

    public function test_la_migracion_sincroniza_las_variantes_existentes(): void
    {
        $enKilo = $this->variante($this->kilo);
        $enPieza = $this->variante($this->pieza);
        $sinUnidad = ProductoVariante::factory()->create(['producto_id' => $this->producto()->id, 'es_granel' => true]);
        DB::table('producto_variantes')->where('id', $enKilo->id)->update(['es_granel' => false]);
        DB::table('producto_variantes')->where('id', $enPieza->id)->update(['es_granel' => true]);

        $migracion = require database_path('../app/Modules/Inventario/Database/Migrations/2026_12_08_000010_sincronizar_granel_de_variantes.php');
        $this->assertFalse((bool) DB::table('producto_variantes')->where('id', $enKilo->id)->value('es_granel'));
        $migracion->up();

        $this->assertTrue((bool) DB::table('producto_variantes')->where('id', $enKilo->id)->value('es_granel'), 'la variante en kg queda a granel');
        $this->assertFalse((bool) DB::table('producto_variantes')->where('id', $enPieza->id)->value('es_granel'), 'la variante en pieza deja de ser a granel');
        // Sin unidad no hay tipo del que derivar: se conserva lo que tenga.
        $this->assertTrue((bool) DB::table('producto_variantes')->where('id', $sinUnidad->id)->value('es_granel'), 'la variante sin unidad conserva su valor');
    }

    public function test_cambiar_el_tipo_de_la_unidad_resincroniza_sus_variantes(): void
    {
        $variante = $this->variante($this->kilo);
        $this->assertTrue((bool) $variante->refresh()->getAttribute('es_granel'));

        $this->putJson('/api/v1/unidades-medida/'.$this->kilo->id, ['tipo' => 'entero'])->assertOk();
        $this->assertFalse((bool) $variante->refresh()->getAttribute('es_granel'));

        $this->putJson('/api/v1/unidades-medida/'.$this->kilo->id, ['tipo' => 'fraccionario'])->assertOk();
        $this->assertTrue((bool) $variante->refresh()->getAttribute('es_granel'));
    }

    public function test_no_pasa_a_entera_con_un_apartado_activo_fraccionario(): void
    {
        $variante = $this->variante($this->kilo);
        $apartado = Apartado::factory()->create(['tenant_id' => $this->usuario->getAttribute('tenant_id'), 'estado' => 'activo']);
        ApartadoDetalle::factory()->create(['apartado_id' => $apartado->id, 'variante_id' => $variante->id, 'cantidad' => '1.500']);

        $this->putJson('/api/v1/unidades-medida/'.$this->kilo->id, ['tipo' => 'entero'])
            ->assertUnprocessable()->assertJsonPath('error_code', 'unidad_con_cantidades_fraccionarias');

        $this->assertSame('fraccionario', $this->kilo->refresh()->getAttribute('tipo'));
        $this->assertTrue((bool) $variante->refresh()->getAttribute('es_granel'));
    }

    public function test_no_pasa_a_entera_con_una_venta_suspendida_fraccionaria(): void
    {
        $variante = $this->variante($this->kilo);
        $suspendida = VentaSuspendida::factory()->create(['tenant_id' => $this->usuario->getAttribute('tenant_id')]);
        VentaSuspendidaLinea::factory()->create(['venta_suspendida_id' => $suspendida->id, 'variante_id' => $variante->id, 'cantidad' => '0.750']);

        $this->putJson('/api/v1/unidades-medida/'.$this->kilo->id, ['tipo' => 'entero'])
            ->assertUnprocessable()->assertJsonPath('error_code', 'unidad_con_cantidades_fraccionarias');

        $this->assertSame('fraccionario', $this->kilo->refresh()->getAttribute('tipo'));
    }

    public function test_pasa_a_entera_si_los_apartados_y_suspendidas_son_enteros(): void
    {
        $variante = $this->variante($this->kilo);
        $apartado = Apartado::factory()->create(['tenant_id' => $this->usuario->getAttribute('tenant_id'), 'estado' => 'activo']);
        ApartadoDetalle::factory()->create(['apartado_id' => $apartado->id, 'variante_id' => $variante->id, 'cantidad' => '2.000']);
        $cancelado = Apartado::factory()->create(['tenant_id' => $this->usuario->getAttribute('tenant_id'), 'estado' => 'cancelado']);
        ApartadoDetalle::factory()->create(['apartado_id' => $cancelado->id, 'variante_id' => $variante->id, 'cantidad' => '1.500']);

        $this->putJson('/api/v1/unidades-medida/'.$this->kilo->id, ['tipo' => 'entero'])->assertOk();

        $this->assertFalse((bool) $variante->refresh()->getAttribute('es_granel'));
    }

    private function producto(): Producto
    {
        return Producto::factory()->create(['tenant_id' => $this->usuario->getAttribute('tenant_id')]);
    }

    private function variante(UnidadMedida $unidad): ProductoVariante
    {
        return ProductoVariante::create(['producto_id' => $this->producto()->id, 'unidad_medida_id' => $unidad->id]);
    }
}
