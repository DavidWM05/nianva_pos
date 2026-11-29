<?php

declare(strict_types=1);

namespace Tests\Feature\Nucleo;

use App\Modules\Nucleo\Database\Seeders\NucleoRolesPermisosSeeder;
use App\Modules\Nucleo\Models\LicenciaLocal;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Services\FuenteConcesion;
use App\Modules\Nucleo\Services\FuenteConcesionLicencia;
use App\Modules\Nucleo\Services\LicenciaClienteService;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use PHPUnit\Framework\Attributes\TestWith;
use Tests\Support\FirmaLicenciaPos;
use Tests\TestCase;

final class LicenciaRelojAtrasadoTest extends TestCase
{
    use FirmaLicenciaPos, RefreshDatabase;

    private const CONFIRMACION = '2026-11-20T12:00:00Z';

    private const EMISOR = 'https://licencias.test';

    private Usuario $admin;

    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo(CarbonImmutable::parse(self::CONFIRMACION));
        $this->prepararFirmaLicencia();
        $this->app->bind(FuenteConcesion::class, FuenteConcesionLicencia::class);
        config(['licencias.permitir_concesion_local' => false, 'licencias.servidor_url' => self::EMISOR]);
        $this->seed(NucleoRolesPermisosSeeder::class);
        $this->admin = Usuario::factory()->admin()->create(['two_factor_confirmed_at' => now()]);
        $this->actingAs($this->admin);
    }

    #[TestWith(['anual'])]
    #[TestWith(['demo'])]
    public function test_retroceder_mas_de_diez_minutos_no_reabre_una_licencia_con_gracia_agotada(string $tipo): void
    {
        $licencia = $this->instalar($tipo);
        $original = $licencia->refresh()->getRawOriginal();
        $inicio = CarbonImmutable::parse(self::CONFIRMACION);
        $this->travelTo($inicio->addDays(8));
        $this->getJson('/api/v1/sesion')->assertOk()->assertJsonPath('data.licencia.motivo', 'gracia_agotada');

        $this->travelTo($inicio->subMinutes(10)->subSecond());
        $this->getJson('/api/v1/sesion')->assertOk()
            ->assertJsonPath('data.licencia.modo_operativo', 'solo_lectura')
            ->assertJsonPath('data.licencia.motivo', 'reloj_atrasado')
            ->assertJsonPath('data.licencia.gracia_hasta', null);
        $this->getJson('/api/v1/licencia-local')->assertOk()
            ->assertJsonPath('data.motivo', 'reloj_atrasado');
        $this->postJson('/api/v1/ventas')->assertForbidden()
            ->assertJsonPath('error_code', 'licencia_solo_lectura')
            ->assertJsonPath('motivo', 'reloj_atrasado');
        $this->assertSame($original, $licencia->refresh()->getRawOriginal());
    }

    #[TestWith(['anual'])]
    #[TestWith(['demo'])]
    #[TestWith(['pago_unico'])]
    public function test_respeta_el_corte_exacto_y_no_bloquea_una_perpetua(string $tipo): void
    {
        $this->instalar($tipo);
        $retroceso = $tipo === 'pago_unico' ? 60 : 10;
        $this->travelTo(CarbonImmutable::parse(self::CONFIRMACION)->subMinutes($retroceso));
        $this->getJson('/api/v1/sesion')->assertOk()
            ->assertJsonPath('data.licencia.modo_operativo', 'operativa')
            ->assertJsonPath('data.licencia.motivo', null);
    }

    #[TestWith(['anual'])]
    #[TestWith(['demo'])]
    public function test_revalidar_guarda_la_hora_de_la_confirmacion(string $tipo): void
    {
        $licencia = $this->instalar($tipo);
        $this->responderActivo($tipo);
        $momento = CarbonImmutable::parse(self::CONFIRMACION)->subMinutes(11);

        $this->travelTo($momento);
        app(LicenciaClienteService::class)->revalidar($licencia);

        $this->assertSame($momento->toDateTimeString(), $licencia->refresh()->ultima_validacion->toDateTimeString());
        $this->getJson('/api/v1/sesion')->assertOk()
            ->assertJsonPath('data.licencia.modo_operativo', 'operativa')
            ->assertJsonPath('data.licencia.motivo', null);
    }

    #[TestWith(['anual'])]
    #[TestWith(['demo'])]
    public function test_revalidar_despues_de_corregir_un_reloj_adelantado_recupera_la_operacion(string $tipo): void
    {
        $licencia = $this->instalar($tipo);
        $this->responderActivo($tipo);
        $cliente = app(LicenciaClienteService::class);

        $adelantado = CarbonImmutable::parse('2027-01-05T12:00:00Z');
        $this->travelTo($adelantado);
        $cliente->revalidar($licencia);
        $this->assertSame($adelantado->toDateTimeString(), $licencia->refresh()->ultima_validacion->toDateTimeString());

        $correcto = CarbonImmutable::parse(self::CONFIRMACION)->addDay();
        $this->travelTo($correcto);
        $this->getJson('/api/v1/sesion')->assertOk()
            ->assertJsonPath('data.licencia.modo_operativo', 'solo_lectura')
            ->assertJsonPath('data.licencia.motivo', 'reloj_atrasado');

        $cliente->revalidar($licencia);
        $this->getJson('/api/v1/sesion')->assertOk()
            ->assertJsonPath('data.licencia.modo_operativo', 'operativa')
            ->assertJsonPath('data.licencia.motivo', null);
        $this->assertSame($correcto->toDateTimeString(), $licencia->refresh()->ultima_validacion->toDateTimeString());
    }

    public function test_el_token_firmado_sin_clientes_no_concede_la_ruta_ni_publica_la_feature(): void
    {
        $this->instalar('anual', ['tpv', 'catalogo']);
        $this->getJson('/api/v1/sesion')->assertOk()
            ->assertJsonPath('data.plan.codigo', 'avanzado')
            ->assertJsonPath('data.plan.features', ['tpv', 'catalogo'])
            ->assertJsonPath('data.licencia.modo_operativo', 'operativa');
        $this->getJson('/api/v1/clientes')->assertForbidden()
            ->assertJsonPath('error_code', 'feature_no_concedida')
            ->assertJsonPath('feature', 'clientes');
    }

    private function responderActivo(string $tipo): void
    {
        Http::fake([self::EMISOR.'/api/validar-licencia' => Http::response([
            'producto_slug' => 'nianva-pos',
            'estado' => 'activa',
            'token' => $this->tokenPos(['tipo' => $tipo, 'fecha_expiracion' => '2027-01-30']),
        ])]);
    }

    /** @param list<string> $features */
    private function instalar(string $tipo, array $features = ['tpv', 'clientes']): LicenciaLocal
    {
        return LicenciaLocal::factory()->create([
            'tenant_id' => $this->admin->tenant_id,
            'tipo' => $tipo,
            'codigo_activacion' => 'NI-AB12-CD34',
            'token_firmado' => $this->tokenPos([
                'tipo' => $tipo,
                'fecha_expiracion' => $tipo === 'pago_unico' ? null : '2027-01-30',
                'features' => $features,
            ]),
            'ultima_validacion' => self::CONFIRMACION,
        ]);
    }
}
