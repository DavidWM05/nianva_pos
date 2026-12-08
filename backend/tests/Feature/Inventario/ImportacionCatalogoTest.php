<?php

declare(strict_types=1);

namespace Tests\Feature\Inventario;

use App\Modules\Inventario\Models\ImportacionCatalogo;
use App\Modules\Inventario\Models\Producto;
use App\Modules\Inventario\Models\ProductoVariante;
use App\Modules\Precios\Models\PrecioEscalon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Testing\TestResponse;
use Tests\Support\PreparaNegocio;
use Tests\TestCase;

final class ImportacionCatalogoTest extends TestCase
{
    use PreparaNegocio;
    use RefreshDatabase;

    public function test_descarga_plantilla_csv_y_xlsx(): void
    {
        $this->prepararNegocio(['inventario.crear']);
        $this->actingAs($this->usuario);

        $csv = $this->get('/api/v1/productos/plantilla?formato=csv')->assertOk()->assertDownload('productos-plantilla.csv');
        $this->assertStringContainsString('codigo_barras', $csv->streamedContent());
        $this->assertStringContainsString('plu', $csv->streamedContent());
        $xlsx = $this->get('/api/v1/productos/plantilla?formato=xlsx')->assertOk()->assertDownload('productos-plantilla.xlsx');
        $this->assertStringStartsWith("PK\x03\x04", $xlsx->streamedContent());
    }

    public function test_previsualiza_csv_windows_1252_y_aplica_sin_duplicar_por_reintento(): void
    {
        Storage::fake('local');
        $this->prepararNegocio(['inventario.crear']);
        $this->actingAs($this->usuario);

        $vista = $this->subir("nombre,tipo,precio_venta,costo,codigo_barras,categoria,departamento\nFotografía,servicio,40,0,FOTO,Copias,Mostrador\n", 'Windows-1252')
            ->assertCreated()
            ->assertJsonPath('data.resumen.crear', 1)
            ->assertJsonPath('data.resumen.categorias.0', 'Copias')
            ->assertJsonPath('data.resumen.departamentos.0', 'Mostrador')
            ->assertJsonCount(0, 'data.errores');
        $this->assertDatabaseMissing('productos', ['nombre' => 'Fotografía']);
        $ruta = '/api/v1/productos/importacion/'.$vista->json('data.id').'/aplicar';
        $llave = ['Idempotency-Key' => (string) Str::ulid()];
        $primera = $this->postJson($ruta, [], $llave)->assertOk()->assertJsonPath('data.estado', 'aplicada')->json();
        $this->postJson($ruta, [], $llave)->assertOk()->assertExactJson($primera);
        $this->assertSame(1, Producto::query()->where('nombre', 'Fotografía')->count());
        $this->assertDatabaseHas('producto_variantes', ['codigo_barras' => 'FOTO', 'costo' => 0]);
        $this->assertDatabaseHas('categorias', ['nombre' => 'Copias', 'tenant_id' => $this->usuario->tenant_id]);
    }

    public function test_previsualiza_errores_por_fila_y_rechaza_aplicar(): void
    {
        Storage::fake('local');
        $this->prepararNegocio(['inventario.crear']);
        $this->actingAs($this->usuario);

        $vista = $this->subir("nombre,tipo,precio_venta,costo\nCopias,servicio,40,\n")->assertCreated()
            ->assertJsonPath('data.errores.0.fila', 2)->assertJsonPath('data.errores.0.columna', 'costo');
        $this->postJson('/api/v1/productos/importacion/'.$vista->json('data.id').'/aplicar')
            ->assertUnprocessable()->assertJsonPath('error_code', 'importacion_con_errores');
        $this->assertDatabaseMissing('productos', ['nombre' => 'Copias']);
    }

    public function test_exportar_y_reimportar_xlsx_sin_cambios_omite_las_variantes(): void
    {
        Storage::fake('local');
        $this->prepararNegocio(['inventario.crear', 'inventario.editar']);
        $this->actingAs($this->usuario);
        $xlsx = $this->get('/api/v1/productos/exportacion?formato=xlsx')->assertOk()->assertDownload('productos-exportacion.xlsx');

        $this->post('/api/v1/productos/importacion', [
            'archivo' => UploadedFile::fake()->createWithContent('catalogo.xlsx', $xlsx->streamedContent()),
            'modo' => 'actualizar',
        ], ['Accept' => 'application/json'])->assertCreated()
            ->assertJsonCount(0, 'data.errores')
            ->assertJsonPath('data.resumen.crear', 0)
            ->assertJsonPath('data.resumen.actualizar', 0)
            ->assertJsonPath('data.resumen.omitir', 1)
            ->assertJsonPath('data.resumen.variantes.omitir', 2);
    }

    public function test_actualiza_por_codigo_o_por_nombre_y_atributos_y_respeta_la_existencia_con_movimientos(): void
    {
        Storage::fake('local');
        $this->prepararNegocio(['inventario.crear', 'inventario.editar']);
        $this->actingAs($this->usuario);
        $this->variante->update(['codigo_barras' => 'EXISTE']);
        $nombre = $this->producto->nombre;

        $vista = $this->subir("nombre,codigo_barras,precio_venta,existencia_inicial,atributo:Talla\n{$nombre},EXISTE,140,999,M\n{$nombre},,120,,L\n", modo: 'actualizar')
            ->assertCreated()->assertJsonCount(0, 'data.errores')
            ->assertJsonPath('data.resumen.actualizar', 1)
            ->assertJsonPath('data.resumen.variantes.actualizar', 2)
            ->assertJsonPath('data.resumen.avisos.0.columna', 'existencia_inicial');
        $this->postJson('/api/v1/productos/importacion/'.$vista->json('data.id').'/aplicar')->assertOk();

        $this->assertDatabaseHas('producto_variantes', ['id' => $this->variante->id, 'precio_venta' => 140]);
        $this->assertDatabaseHas('producto_variantes', ['id' => $this->varianteExtra->id, 'precio_venta' => 120]);
        $this->assertDatabaseHas('inventario_stock', ['variante_id' => $this->variante->id, 'sucursal_id' => $this->sucursal->id, 'stock_actual' => 50]);
    }

    public function test_aplica_saldo_y_lote_inicial_y_excluye_otro_tenant(): void
    {
        Storage::fake('local');
        $this->prepararNegocio(['inventario.crear']);
        $this->actingAs($this->usuario);
        $otra = ImportacionCatalogo::factory()->create(['tenant_id' => $this->tenantB->id]);
        $this->postJson('/api/v1/productos/importacion/'.$otra->ulid.'/aplicar')->assertNotFound();

        $vista = $this->subir("nombre,costo,codigo_barras,existencia_inicial,stock_minimo,maneja_lotes,lote,caducidad\nAceite,25,ACEITE-D2,6,2,1,LOTE-D2,2099-12-31\n")
            ->assertCreated()->assertJsonCount(0, 'data.errores');
        $this->postJson('/api/v1/productos/importacion/'.$vista->json('data.id').'/aplicar')->assertOk();
        $variante = ProductoVariante::query()->where('codigo_barras', 'ACEITE-D2')->firstOrFail();

        $this->assertDatabaseHas('inventario_stock', ['variante_id' => $variante->id, 'stock_actual' => 6, 'stock_minimo' => 2]);
        $this->assertDatabaseHas('inventario_lotes', ['variante_id' => $variante->id, 'codigo' => 'LOTE-D2', 'fecha_caducidad' => '2099-12-31', 'cantidad' => 6]);
        $this->assertDatabaseHas('kardex', ['variante_id' => $variante->id, 'motivo' => 'saldo_inicial', 'cantidad' => 6]);
    }

    public function test_rechaza_archivos_con_mas_de_dos_mil_filas(): void
    {
        Storage::fake('local');
        $this->prepararNegocio(['inventario.crear']);
        $this->actingAs($this->usuario);
        $contenido = "nombre,costo\n".str_repeat("Copias,0\n", 2001);

        $this->subir($contenido)->assertUnprocessable()
            ->assertJsonPath('error_code', 'importacion_excede_limite')
            ->assertJsonPath('limite', 2000)
            ->assertJsonPath('message', 'El archivo pasa de 2000 filas. Divide el catálogo en varios archivos.');
    }

    public function test_no_aplica_una_importacion_vencida_y_se_depura(): void
    {
        Storage::fake('local');
        $this->prepararNegocio(['inventario.crear']);
        $this->actingAs($this->usuario);
        $vista = $this->subir("nombre,costo\nCopias,0\n")->assertCreated();
        $importacion = ImportacionCatalogo::query()->where('ulid', $vista->json('data.id'))->firstOrFail();
        Storage::disk('local')->assertExists($importacion->archivo);
        $this->travel(25)->hours();

        $this->postJson('/api/v1/productos/importacion/'.$importacion->ulid.'/aplicar')
            ->assertUnprocessable()->assertJsonPath('error_code', 'importacion_vencida');
        $this->artisan('inventario:depurar-importaciones')->assertSuccessful();
        Storage::disk('local')->assertMissing($importacion->archivo);
        $this->assertModelMissing($importacion);
    }

    public function test_previsualiza_dos_mil_filas_validas_en_sqlite(): void
    {
        Storage::fake('local');
        $this->prepararNegocio(['inventario.crear']);
        $this->actingAs($this->usuario);
        $contenido = "nombre,costo\n";
        for ($i = 1; $i <= 2000; $i++) {
            $contenido .= "Producto {$i},0\n";
        }

        $this->subir($contenido)->assertCreated()->assertJsonCount(0, 'data.errores')
            ->assertJsonPath('data.resumen.crear', 2000);
    }

    public function test_valida_y_guarda_escalones_de_catalogo_sin_borrar_los_que_no_caben_en_el_archivo(): void
    {
        Storage::fake('local');
        $this->prepararNegocio(['inventario.crear', 'inventario.editar']);
        $this->actingAs($this->usuario);
        $cabecera = "nombre,costo,codigo_barras,mayoreo_desde_1,mayoreo_precio_1,mayoreo_desde_2,mayoreo_precio_2\n";
        $this->subir($cabecera."Copias,0,MAYOREO-D2,2,30,5,35\n")
            ->assertCreated()->assertJsonPath('data.errores.0.columna', 'mayoreo_precio_2');
        $id = $this->subir($cabecera."Copias,0,MAYOREO-D2,2,30,5,25\n")
            ->assertCreated()->assertJsonCount(0, 'data.errores')->json('data.id');
        $this->postJson('/api/v1/productos/importacion/'.$id.'/aplicar')->assertOk();
        $variante = ProductoVariante::query()->where('codigo_barras', 'MAYOREO-D2')->firstOrFail();
        $this->assertDatabaseHas('precio_escalones', ['variante_id' => $variante->id, 'cantidad_minima' => 5, 'precio' => 25]);
        PrecioEscalon::factory()->create([
            'tenant_id' => $this->usuario->tenant_id, 'variante_id' => $variante->id, 'cantidad_minima' => 10, 'precio' => 20,
        ]);

        $id = $this->subir($cabecera."Copias,0,MAYOREO-D2,2,30,5,24\n", modo: 'actualizar')
            ->assertCreated()->assertJsonPath('data.resumen.actualizar', 1)->json('data.id');
        $this->postJson('/api/v1/productos/importacion/'.$id.'/aplicar')->assertOk();
        $this->assertDatabaseHas('precio_escalones', ['variante_id' => $variante->id, 'cantidad_minima' => 5, 'precio' => 24]);
        $this->assertDatabaseHas('precio_escalones', ['variante_id' => $variante->id, 'cantidad_minima' => 10, 'precio' => 20]);
    }

    public function test_importa_y_exporta_el_plu_sin_repetirlo_en_el_archivo(): void
    {
        Storage::fake('local');
        $this->prepararNegocio(['inventario.crear', 'inventario.editar']);
        $this->actingAs($this->usuario);
        $cabecera = "nombre,precio_venta,costo,plu\n";

        $this->subir($cabecera."Bistec,150,90,123\nMolida,120,70,123\nChuleta,130,80,0125\n")
            ->assertCreated()
            ->assertJsonFragment(['fila' => 3, 'columna' => 'plu', 'mensaje' => 'El PLU está repetido en el archivo.'])
            ->assertJsonFragment(['fila' => 4, 'columna' => 'plu']);

        $id = $this->subir($cabecera."Bistec,150,90,123\nMolida,120,70,124\n")->assertCreated()->assertJsonCount(0, 'data.errores')->json('data.id');
        $this->postJson('/api/v1/productos/importacion/'.$id.'/aplicar')->assertOk();
        $this->assertDatabaseHas('producto_variantes', ['plu' => '123', 'tenant_id' => $this->usuario->tenant_id]);
        $this->assertDatabaseHas('producto_variantes', ['plu' => '124', 'tenant_id' => $this->usuario->tenant_id]);

        $csv = $this->get('/api/v1/productos/exportacion?formato=csv')->assertOk()->streamedContent();
        $filas = array_map('str_getcsv', array_values(array_filter(preg_split('/\r?\n/', ltrim($csv, "\u{FEFF}")))));
        $plu = array_search('plu', $filas[0], true);
        $this->assertContains('123', array_column(array_slice($filas, 1), $plu));
    }

    private function subir(string $contenido, string $codificacion = 'UTF-8', string $modo = 'crear'): TestResponse
    {
        return $this->post('/api/v1/productos/importacion', [
            'modo' => $modo,
            'archivo' => UploadedFile::fake()->createWithContent('catalogo.csv', mb_convert_encoding($contenido, $codificacion, 'UTF-8')),
        ], ['Accept' => 'application/json']);
    }
}
