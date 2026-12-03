<?php

declare(strict_types=1);

namespace Tests\Feature\Inventario;

use App\Modules\Inventario\Models\Producto;
use App\Modules\Nucleo\Models\Permiso;
use App\Modules\Nucleo\Models\Rol;
use App\Modules\Nucleo\Models\Usuario;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ImagenProductoTest extends TestCase
{
    use RefreshDatabase;

    private Producto $producto;

    private Usuario $usuario;

    protected function setUp(): void
    {
        parent::setUp();

        Storage::fake('local');
        $this->usuario = Usuario::factory()->create();
        $this->producto = Producto::factory()->create(['tenant_id' => $this->usuario->tenant_id]);
        $rol = Rol::factory()->create(['tenant_id' => $this->usuario->tenant_id]);
        $rol->permisos()->attach(Permiso::firstOrCreate(
            ['nombre' => 'inventario.editar'],
            ['modulo' => 'inventario', 'accion' => 'editar'],
        ));
        $this->usuario->roles()->attach($rol);
        $this->actingAs($this->usuario->refresh());
    }

    private function imagen(string $nombre): UploadedFile
    {
        $extension = pathinfo($nombre, PATHINFO_EXTENSION);
        $formato = $extension === 'jpg' ? 'jpeg' : $extension;

        return UploadedFile::fake()->createWithContent(
            $nombre,
            (string) file_get_contents(base_path("tests/Fixtures/imagenes-producto/pixel.{$formato}")),
        );
    }

    private function ruta(): string
    {
        return "/api/v1/productos/{$this->producto->id}/imagen";
    }

    public function test_la_firma_vigente_sirve_webp_con_cache_privada(): void
    {
        $url = $this->postJson($this->ruta(), ['imagen' => $this->imagen('foto.webp')])
            ->assertSuccessful()->json('data.imagen_url');

        $respuesta = $this->get($url)->assertOk()->assertHeader('Content-Type', 'image/webp');
        $cache = $respuesta->headers->get('Cache-Control', '');
        $this->assertStringContainsString('private', $cache);
        $this->assertMatchesRegularExpression('/(?:^|,\s*)max-age=\d+/', $cache);
        $this->assertSame(file_get_contents(base_path('tests/Fixtures/imagenes-producto/pixel.webp')), $respuesta->streamedContent());
    }

    public function test_la_firma_alterada_o_vencida_y_el_producto_borrado_se_rechazan(): void
    {
        config(['imagenes-productos.vigencia_minutos' => 1]);
        $url = $this->postJson($this->ruta(), ['imagen' => $this->imagen('foto.png')])
            ->assertSuccessful()->json('data.imagen_url');

        $this->get($url.'&alterado=1')->assertForbidden();
        $this->travel(2)->minutes();
        $this->get($url)->assertForbidden();
        $this->travelBack();

        $this->producto->refresh()->delete();
        $this->get($url)->assertNotFound();
    }

    public function test_alterar_el_producto_o_la_version_no_autoriza_otro_archivo(): void
    {
        $url = $this->postJson($this->ruta(), ['imagen' => $this->imagen('foto.png')])
            ->assertSuccessful()->json('data.imagen_url');
        $ajeno = Producto::factory()->create();
        $rutaAjena = str_replace("/productos/{$this->producto->id}/", "/productos/{$ajeno->id}/", $url);
        $versionAlterada = preg_replace('~/imagen/[A-Za-z0-9]{40}\?~', '/imagen/'.str_repeat('0', 40).'?', $url);

        $this->actingAs(Usuario::factory()->create(['tenant_id' => $ajeno->tenant_id]));
        $this->get($rutaAjena)->assertForbidden();
        $this->get($versionAlterada)->assertForbidden();
    }

    public function test_reemplazar_invalida_la_firma_anterior_aunque_siga_vigente(): void
    {
        $url = $this->postJson($this->ruta(), ['imagen' => $this->imagen('foto.png')])
            ->assertSuccessful()->json('data.imagen_url');
        $nueva = $this->postJson($this->ruta(), ['imagen' => $this->imagen('foto.webp')])
            ->assertSuccessful()->json('data.imagen_url');

        $this->assertNotSame($url, $nueva);
        $this->get($url)->assertNotFound();
        $this->get($nueva)->assertOk();
    }

    public function test_reemplaza_y_quita_archivos_y_publica_url_completa(): void
    {
        $primera = $this->postJson($this->ruta(), ['imagen' => $this->imagen('primera.jpg')])->assertSuccessful();
        $url = $primera->json('data.imagen_url');
        $this->assertMatchesRegularExpression('~^https?://~', $url);
        [$archivo] = Storage::disk('local')->allFiles();

        $this->postJson($this->ruta(), ['imagen' => $this->imagen('segunda.png')])->assertSuccessful();
        Storage::disk('local')->assertMissing($archivo);
        $this->assertCount(1, Storage::disk('local')->allFiles());

        $this->deleteJson($this->ruta())->assertSuccessful()->assertJsonPath('data.imagen_url', null);
        $this->assertSame([], Storage::disk('local')->allFiles());
    }

    public function test_borrado_logico_conserva_el_archivo_y_borrado_fisico_lo_quita(): void
    {
        $this->postJson($this->ruta(), [
            'imagen' => $this->imagen('foto.png'),
        ])->assertSuccessful();
        [$archivo] = Storage::disk('local')->allFiles();

        $producto = $this->producto->refresh();
        $producto->delete();
        Storage::disk('local')->assertExists($archivo);

        $producto->forceDelete();

        Storage::disk('local')->assertMissing($archivo);
    }

    public function test_rechaza_formato_tamano_y_archivo_falso(): void
    {
        $falso = UploadedFile::fake()->createWithContent('falsa.png', 'esto no es una imagen');
        foreach ([
            $this->imagen('no-permitida.gif'),
            $this->imagen('grande.png')->size(2049),
            new UploadedFile($falso->getPathname(), 'falsa.png', 'image/png', null, true),
        ] as $archivo) {
            $this->postJson($this->ruta(), ['imagen' => $archivo])
                ->assertUnprocessable()->assertJsonValidationErrors('imagen');
        }
        $this->assertSame([], Storage::disk('local')->allFiles());
    }

    public function test_aisla_por_tenant_y_aplica_permiso_de_edicion(): void
    {
        $ajeno = Producto::factory()->create();
        $this->deleteJson("/api/v1/productos/{$ajeno->id}/imagen")->assertNotFound();
        $this->postJson("/api/v1/productos/{$ajeno->id}/imagen", [
            'imagen' => $this->imagen('foto.png'),
        ])->assertNotFound();

        $this->actingAs(Usuario::factory()->create(['tenant_id' => $this->usuario->tenant_id]));
        $this->deleteJson($this->ruta())->assertForbidden();
        $this->postJson($this->ruta(), ['imagen' => $this->imagen('foto.png')])->assertForbidden();
    }
}
