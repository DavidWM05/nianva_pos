<?php

declare(strict_types=1);

namespace Tests\Feature\Nucleo;

use App\Modules\Auditoria\Models\Auditoria;
use App\Modules\Nucleo\Database\Seeders\NucleoRolesPermisosSeeder;
use App\Modules\Nucleo\Models\LicenciaLocal;
use App\Modules\Nucleo\Models\Usuario;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use Tests\Support\FirmaLicenciaPos;
use Tests\TestCase;

final class LicenciaActivacionHttpTest extends TestCase
{
    use FirmaLicenciaPos, RefreshDatabase;

    private Usuario $admin;

    protected function setUp(): void
    {
        parent::setUp();
        $this->prepararFirmaLicencia();
        config(['licencias.servidor_url' => 'https://licencias.test']);
        $this->seed(NucleoRolesPermisosSeeder::class);
        config(['sanctum.stateful' => ['localhost:4200']]);
        $this->admin = Usuario::factory()->admin()->create(['two_factor_confirmed_at' => now()]);
    }

    public function test_activa_desde_http_sin_publicar_ni_auditar_secretos(): void
    {
        $token = $this->tokenPos();
        Http::fake([
            'https://licencias.test/api/validar-licencia' => Http::response([
                'producto_slug' => 'nianva-pos',
                'tipo' => 'pago_unico',
                'estado' => 'activa',
                'token' => $token,
                'fecha_expiracion' => null,
            ], 200),
        ]);

        $respuesta = $this->actingAs($this->admin)
            ->withHeader('Referer', 'http://localhost:4200/')
            ->postJson('/api/v1/licencia-local/activar', ['codigo' => '  NI-AB12-CD34  ']);

        $respuesta->assertOk()
            ->assertJsonMissingPath('data.codigo_activacion')
            ->assertJsonMissingPath('data.token_firmado')
            ->assertJsonMissingPath('data.identificador_instancia');
        $this->assertStringNotContainsString('NI-AB12-CD34', $respuesta->getContent());
        $this->assertStringNotContainsString($token, $respuesta->getContent());

        $this->assertDatabaseHas('licencia_local', [
            'tenant_id' => $this->admin->tenant_id,
            'estado' => 'activa',
            'tipo' => 'pago_unico',
        ]);
        $this->assertDatabaseMissing('auditoria', ['cambios' => 'NI-AB12-CD34']);
    }

    public function test_rechazo_deja_auditoria_sin_licencia_y_sin_codigo(): void
    {
        Http::fake([
            'https://licencias.test/api/validar-licencia' => Http::response([], 404),
        ]);

        $respuesta = $this->actingAs($this->admin)
            ->withHeader('Referer', 'http://localhost:4200/')
            ->postJson('/api/v1/licencia-local/activar', ['codigo' => 'NI-AB12-CD34']);

        $respuesta->assertUnprocessable()
            ->assertJsonPath('error_code', 'licencia_activacion_fallida')
            ->assertJsonPath('motivo', 'codigo_no_encontrado');
        $this->assertStringNotContainsString('NI-AB12-CD34', $respuesta->getContent());
        $fila = Auditoria::query()->latest('id')->firstOrFail();
        $this->assertSame(0, $fila->registro_id);
        $this->assertNull($fila->cambios['licencia_id']);
        $this->assertStringNotContainsString('NI-AB12-CD34', json_encode($fila->cambios, JSON_THROW_ON_ERROR));
    }

    public function test_requiere_permiso_licencia_activar(): void
    {
        $vendedor = Usuario::factory()->create();

        $this->actingAs($vendedor)
            ->withHeader('Referer', 'http://localhost:4200/')
            ->postJson('/api/v1/licencia-local/activar', ['codigo' => 'NI-AB12-CD34'])
            ->assertForbidden();
    }

    public function test_limita_los_intentos_por_minuto(): void
    {
        Http::fake([
            'https://licencias.test/api/validar-licencia' => Http::response([], 404),
        ]);

        for ($intento = 1; $intento <= 5; $intento++) {
            $this->actingAs($this->admin)
                ->withHeader('Referer', 'http://localhost:4200/')
                ->postJson('/api/v1/licencia-local/activar', ['codigo' => 'NI-AB12-CD34'])
                ->assertUnprocessable();
        }

        $this->actingAs($this->admin)
            ->withHeader('Referer', 'http://localhost:4200/')
            ->postJson('/api/v1/licencia-local/activar', ['codigo' => 'NI-AB12-CD34'])
            ->assertStatus(429);
    }

    public function test_el_codigo_debe_medir_entre_8_y_40_caracteres(): void
    {
        $this->actingAs($this->admin)
            ->withHeader('Referer', 'http://localhost:4200/')
            ->postJson('/api/v1/licencia-local/activar', ['codigo' => 'corto'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('codigo');
    }

    public function test_la_licencia_local_no_se_expone_en_la_respuesta(): void
    {
        $token = $this->tokenPos();
        LicenciaLocal::sinTenant()->create([
            'tenant_id' => $this->admin->tenant_id,
            'tipo' => 'pago_unico',
            'estado' => 'revocada',
            'fecha_inicio' => now()->toDateString(),
            'codigo_activacion' => 'NI-AB12-CD34',
            'token_firmado' => $token,
        ]);

        Http::fake([
            'https://licencias.test/api/validar-licencia' => Http::response([
                'producto_slug' => 'nianva-pos',
                'tipo' => 'pago_unico',
                'estado' => 'activa',
                'token' => $token,
                'fecha_expiracion' => null,
            ], 200),
        ]);

        $respuesta = $this->actingAs($this->admin)
            ->withHeader('Referer', 'http://localhost:4200/')
            ->postJson('/api/v1/licencia-local/activar', ['codigo' => 'NI-AB12-CD34']);

        $respuesta->assertOk();
        $this->assertStringNotContainsString($token, $respuesta->getContent());
        $this->assertStringNotContainsString('NI-AB12-CD34', $respuesta->getContent());
    }

    public function test_emisor_inalcanzable_responde_503_y_audita_el_motivo(): void
    {
        Http::fake([
            'https://licencias.test/api/validar-licencia' => fn () => throw new ConnectionException('sin conexion'),
        ]);

        $this->actingAs($this->admin)
            ->withHeader('Referer', 'http://localhost:4200/')
            ->postJson('/api/v1/licencia-local/activar', ['codigo' => 'NI-AB12-CD34'])
            ->assertStatus(503)
            ->assertJsonPath('error_code', 'licencia_servidor_no_disponible');

        $fila = Auditoria::query()->latest('id')->firstOrFail();
        $this->assertSame('fallida', $fila->cambios['resultado']);
        $this->assertSame('sin_conexion', $fila->cambios['motivo']);
    }

    public function test_instancia_distinta_sin_token_responde_422_con_su_motivo(): void
    {
        Http::fake([
            'https://licencias.test/api/validar-licencia' => Http::response(['estado' => 'instancia_distinta'], 200),
        ]);

        $this->actingAs($this->admin)
            ->withHeader('Referer', 'http://localhost:4200/')
            ->postJson('/api/v1/licencia-local/activar', ['codigo' => 'NI-AB12-CD34'])
            ->assertUnprocessable()
            ->assertJsonPath('error_code', 'licencia_activacion_fallida')
            ->assertJsonPath('motivo', 'instancia_distinta');
    }

    public function test_auditoria_exitosa_guarda_licencia_y_no_contiene_secretos(): void
    {
        $token = $this->tokenPos();
        Http::fake([
            'https://licencias.test/api/validar-licencia' => Http::response([
                'producto_slug' => 'nianva-pos',
                'tipo' => 'pago_unico',
                'estado' => 'activa',
                'token' => $token,
                'fecha_expiracion' => null,
            ], 200),
        ]);

        $this->actingAs($this->admin)
            ->withHeader('Referer', 'http://localhost:4200/')
            ->postJson('/api/v1/licencia-local/activar', ['codigo' => 'NI-AB12-CD34'])
            ->assertOk();

        $licencia = LicenciaLocal::sinTenant()->where('tenant_id', $this->admin->tenant_id)->firstOrFail();
        $fila = Auditoria::query()->latest('id')->firstOrFail();
        $cambios = json_encode($fila->cambios, JSON_THROW_ON_ERROR);

        $this->assertSame('exitosa', $fila->cambios['resultado']);
        $this->assertSame($licencia->id, $fila->cambios['licencia_id']);
        $this->assertStringNotContainsString('NI-AB12-CD34', $cambios);
        $this->assertStringNotContainsString($token, $cambios);
    }
}
