<?php

declare(strict_types=1);

namespace Tests\Feature\Nucleo;

use App\Modules\Nucleo\Database\Seeders\NucleoRolesPermisosSeeder;
use App\Modules\Nucleo\Models\LicenciaLocal;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Services\EstadoLicenciaPos;
use App\Modules\Nucleo\Services\FuenteConcesion;
use App\Modules\Nucleo\Services\FuenteConcesionLicencia;
use Carbon\CarbonImmutable;
use Illuminate\Database\Events\QueryExecuted;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Env;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Psr\Clock\ClockInterface;
use Tests\Support\FirmaLicenciaPos;
use Tests\TestCase;

final class PeriodoPruebaPosTest extends TestCase
{
    use FirmaLicenciaPos, RefreshDatabase;

    private const INICIO = '2026-11-28T12:00:00Z';

    private const FIN = '2026-12-13T12:00:00Z';

    private Usuario $usuario;

    private CarbonImmutable $instante;

    protected function setUp(): void
    {
        parent::setUp();
        $this->app->bind(FuenteConcesion::class, FuenteConcesionLicencia::class);
        config(['licencias.permitir_concesion_local' => false]);
        $this->instante = CarbonImmutable::parse(self::INICIO);
        $this->app->instance(ClockInterface::class, new class(fn () => $this->instante) implements ClockInterface
        {
            public function __construct(private readonly \Closure $instante) {}

            public function now(): \DateTimeImmutable
            {
                return ($this->instante)();
            }
        });
        $this->seed(NucleoRolesPermisosSeeder::class);
        $this->usuario = Usuario::factory()->admin()->create(['two_factor_confirmed_at' => $this->instante]);
        $this->actingAs($this->usuario)->withHeader('Referer', 'http://localhost:4200/');
    }

    public function test_primer_uso_guarda_el_inicio_y_publica_el_fin_con_basico(): void
    {
        $this->getJson('/api/v1/sesion')->assertOk()
            ->assertJsonPath('data.plan.codigo', 'basico')
            ->assertJsonPath('data.licencia.estado', 'sin_licencia')
            ->assertJsonPath('data.licencia.modo_operativo', 'operativa')
            ->assertJsonPath('data.licencia.prueba_hasta', self::FIN);
        $fila = LicenciaLocal::sinTenant()->sole();
        $this->assertSame('2026-11-28 12:00:00', $fila->getRawOriginal('prueba_desde'));
        $this->assertFalse($fila->tieneCredencial());
    }

    public function test_el_dia_14_opera_y_en_el_corte_bloquea_escrituras(): void
    {
        $this->getJson('/api/v1/sesion')->assertOk();
        $this->instante = $this->instante->addDays(14);
        $this->getJson('/api/v1/sesion')->assertOk()->assertJsonPath('data.licencia.modo_operativo', 'operativa');
        $this->instante = CarbonImmutable::parse(self::FIN);
        $this->getJson('/api/v1/sesion')->assertOk()
            ->assertJsonPath('data.licencia.estado', 'sin_licencia')
            ->assertJsonPath('data.licencia.modo_operativo', 'solo_lectura')
            ->assertJsonPath('data.licencia.motivo', 'prueba_vencida')
            ->assertJsonPath('data.licencia.prueba_hasta', self::FIN);
        $this->postJson('/api/v1/ventas')->assertForbidden()
            ->assertJsonPath('error_code', 'licencia_solo_lectura')
            ->assertJsonPath('motivo', 'prueba_vencida');
    }

    public function test_un_reloj_atrasado_cierra_la_prueba(): void
    {
        $this->getJson('/api/v1/sesion')->assertOk();
        $this->instante = $this->instante->subSecond();
        $this->getJson('/api/v1/sesion')->assertOk()
            ->assertJsonPath('data.licencia.motivo', 'prueba_vencida');
    }

    public function test_una_fila_vacia_se_inicia_una_sola_vez(): void
    {
        $licencia = LicenciaLocal::factory()->create(['tenant_id' => $this->usuario->tenant_id]);
        $this->getJson('/api/v1/sesion')->assertOk()->assertJsonPath('data.licencia.prueba_hasta', self::FIN);
        $this->instante = $this->instante->addDays(3);
        $this->getJson('/api/v1/sesion')->assertOk()->assertJsonPath('data.licencia.prueba_hasta', self::FIN);
        $this->assertSame('2026-11-28 12:00:00', $licencia->refresh()->getRawOriginal('prueba_desde'));
    }

    public function test_dos_evaluaciones_intercaladas_comparten_el_inicio_ganador(): void
    {
        $estado = app(EstadoLicenciaPos::class);
        $interna = null;
        $lecturas = 0;
        DB::listen(function (QueryExecuted $consulta) use ($estado, &$interna, &$lecturas): void {
            if ($interna !== null || ! str_starts_with(strtolower($consulta->sql), 'select')
                || ! str_contains($consulta->sql, 'licencia_local') || ++$lecturas !== 1) {
                return;
            }
            // La otra evaluación gana después de la lectura vacía y antes del savepoint del INSERT.
            // F7-PRUEBA: ahora gana antes de adquirir el candado compartido con la activación.
            $interna = [];
            $original = $this->instante;
            $this->instante = $original->addSecond();
            $estado->iniciarPrueba($this->usuario->tenant_id);
            $interna = $estado->paraSesion($this->usuario->tenant_id);
            $this->instante = $original;
        });

        $estado->iniciarPrueba($this->usuario->tenant_id);
        $externa = $estado->paraSesion($this->usuario->tenant_id);
        $this->assertNotNull($interna);
        $this->assertSame('2026-12-13T12:00:01Z', $interna['prueba_hasta']);
        $this->assertSame($interna['prueba_hasta'], $externa['prueba_hasta']);
        $this->assertDatabaseCount('licencia_local', 1);
    }

    public function test_activar_por_http_termina_la_prueba_vencida(): void
    {
        $this->vencerPruebaYActivar();
        $this->getJson('/api/v1/sesion')->assertOk()
            ->assertJsonPath('data.licencia.estado', 'activa')
            ->assertJsonPath('data.licencia.modo_operativo', 'operativa')
            ->assertJsonPath('data.licencia.prueba_hasta', null);
        $this->assertSame('2026-11-28 12:00:00', LicenciaLocal::sinTenant()->sole()->getRawOriginal('prueba_desde'));
    }

    public function test_perder_la_credencial_no_reinicia_la_prueba(): void
    {
        $this->vencerPruebaYActivar();
        LicenciaLocal::sinTenant()->sole()->update(['codigo_activacion' => null, 'token_firmado' => null]);
        $this->getJson('/api/v1/sesion')->assertOk()
            ->assertJsonPath('data.licencia.motivo', 'prueba_vencida')
            ->assertJsonPath('data.licencia.prueba_hasta', self::FIN);
    }

    public function test_la_concesion_local_omite_incluso_una_prueba_ya_vencida(): void
    {
        $this->getJson('/api/v1/sesion')->assertOk()->assertJsonPath('data.licencia.prueba_hasta', self::FIN);
        config(['licencias.permitir_concesion_local' => true]);
        $this->instante = $this->instante->addYear();
        $this->getJson('/api/v1/sesion')->assertOk()
            ->assertJsonPath('data.licencia.modo_operativo', 'operativa')
            ->assertJsonPath('data.licencia.prueba_hasta', null);
        LicenciaLocal::sinTenant()->delete();
        $this->getJson('/api/v1/sesion')->assertOk()->assertJsonPath('data.licencia.prueba_hasta', null);
        $this->assertDatabaseCount('licencia_local', 0);
    }

    public function test_el_entorno_no_puede_cambiar_los_15_dias(): void
    {
        $variables = Env::getRepository();
        $anterior = $variables->get('LICENCIAS_DIAS_PRUEBA');
        $variables->set('LICENCIAS_DIAS_PRUEBA', '365');
        try {
            $config = require config_path('licencias.php');
            $this->assertSame(15, $config['dias_prueba'] ?? null);
        } finally {
            if ($anterior === null) {
                $variables->clear('LICENCIAS_DIAS_PRUEBA');
            } else {
                $variables->set('LICENCIAS_DIAS_PRUEBA', $anterior);
            }
        }
    }

    public function test_mutacion_rechazada_por_falta_de_llave_no_inicia_la_prueba(): void
    {
        $this->sinLlave()->postJson('/api/v1/ventas')->assertUnprocessable()
            ->assertJsonPath('error_code', 'idempotencia_clave_invalida');
        $this->assertDatabaseCount('licencia_local', 0);
    }

    public function test_solo_get_sesion_inicia_la_prueba_y_conserva_el_primer_inicio(): void
    {
        $estado = app(EstadoLicenciaPos::class);
        $estado->licencia($this->usuario->tenant_id);
        $this->assertDatabaseCount('licencia_local', 0);

        $this->getJson('/api/v1/sesion')->assertOk()->assertJsonPath('data.licencia.prueba_hasta', self::FIN);
        $this->instante = $this->instante->addDay();
        $this->getJson('/api/v1/sesion')->assertOk()->assertJsonPath('data.licencia.prueba_hasta', self::FIN);

        $licencia = LicenciaLocal::sinTenant()->sole();
        $this->assertNull($licencia->getAttribute('tipo'));
        $this->assertSame('2026-11-28 12:00:00', $licencia->getRawOriginal('prueba_desde'));
    }

    public function test_evaluar_la_sesion_sin_prueba_iniciada_devuelve_modo_operativo_sin_fecha(): void
    {
        $estado = app(EstadoLicenciaPos::class)->paraSesion($this->usuario->tenant_id);

        $this->assertSame('sin_licencia', $estado['estado']);
        $this->assertSame('operativa', $estado['modo_operativo']);
        $this->assertNull($estado['motivo']);
        $this->assertNull($estado['prueba_hasta']);
        $this->assertDatabaseCount('licencia_local', 0);
    }

    private function vencerPruebaYActivar(): void
    {
        $this->getJson('/api/v1/sesion')->assertOk();
        $this->instante = CarbonImmutable::parse(self::FIN);
        $this->getJson('/api/v1/sesion')->assertOk()->assertJsonPath('data.licencia.motivo', 'prueba_vencida');
        $this->prepararFirmaLicencia();
        config(['licencias.servidor_url' => 'https://licencias.test']);
        Http::fake(['https://licencias.test/api/validar-licencia' => Http::response([
            'producto_slug' => 'nianva-pos', 'tipo' => 'pago_unico', 'estado' => 'activa',
            'token' => $this->tokenPos(), 'fecha_expiracion' => null,
        ])]);
        $this->postJson('/api/v1/licencia-local/activar', ['codigo' => 'NI-AB12-CD34'])->assertOk();
    }
}
