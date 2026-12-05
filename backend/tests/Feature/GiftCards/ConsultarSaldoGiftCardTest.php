<?php

declare(strict_types=1);

namespace Tests\Feature\GiftCards;

use App\Modules\GiftCards\Models\GiftCard;
use App\Modules\GiftCards\Services\GiftCardService;
use App\Modules\Nucleo\Database\Seeders\NucleoRolesPermisosSeeder;
use App\Modules\Nucleo\Models\Permiso;
use App\Modules\Nucleo\Models\Rol;
use App\Modules\Nucleo\Models\Tenant;
use App\Modules\Nucleo\Models\Usuario;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

final class ConsultarSaldoGiftCardTest extends TestCase
{
    use RefreshDatabase;

    private const PERMISO = 'gift_cards.consultar_saldo';

    private Tenant $tenant;

    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo(now()->setDate(2026, 12, 5)->setTime(12, 0));
        $this->tenant = Tenant::factory()->create();
    }

    public function test_consulta_con_permiso_especifico_aun_sin_permiso_de_ver_gift_cards(): void
    {
        $this->autenticar(self::PERMISO);
        $tarjeta = $this->tarjeta(['fecha_expiracion' => '2026-12-05']);

        $this->consultar($tarjeta->codigo)->assertOk()
            ->assertJsonPath('data.saldo', '100.00')
            ->assertJsonPath('data.fecha_vencimiento', '2026-12-05')
            ->assertJsonPath('data.utilizable', true);
    }

    public function test_rechaza_al_usuario_con_permiso_de_ver_pero_sin_permiso_de_consultar_saldo(): void
    {
        $this->autenticar('gift_cards.ver');

        $this->consultar($this->tarjeta()->codigo)->assertForbidden()
            ->assertJsonPath('error_code', 'sin_permiso');
    }

    public function test_otro_tenant_responde_igual_que_un_codigo_inexistente(): void
    {
        $this->autenticar(self::PERMISO);
        $otro = Tenant::factory()->create();
        $tarjeta = GiftCard::factory()->create(['tenant_id' => $otro->id, 'cliente_id' => null]);

        $ajena = $this->consultar($tarjeta->codigo);
        $inexistente = $this->consultar('GC-INEXISTENTE');

        $ajena->assertNotFound()->assertJsonPath('error_code', 'gift_card_saldo_no_disponible');
        $inexistente->assertNotFound()->assertExactJson($ajena->json());
    }

    public function test_no_distingue_una_tarjeta_cancelada_de_un_codigo_inexistente(): void
    {
        $this->autenticar(self::PERMISO);
        $tarjeta = $this->tarjeta(['estado' => 'cancelada']);

        $this->consultar($tarjeta->codigo)->assertNotFound()
            ->assertJsonPath('error_code', 'gift_card_saldo_no_disponible')
            ->assertExactJson($this->consultar('GC-INEXISTENTE')->json());
    }

    public function test_no_distingue_una_tarjeta_vencida_de_un_codigo_inexistente(): void
    {
        $this->autenticar(self::PERMISO);
        $tarjeta = $this->tarjeta(['estado' => 'activa', 'fecha_expiracion' => '2026-12-04']);
        $expirada = $this->tarjeta(['estado' => 'expirada', 'fecha_expiracion' => null]);
        $inexistente = $this->consultar('GC-INEXISTENTE');

        foreach ([$tarjeta, $expirada] as $vencida) {
            $this->consultar($vencida->codigo)->assertNotFound()
                ->assertJsonPath('error_code', 'gift_card_saldo_no_disponible')
                ->assertExactJson($inexistente->json());
        }
    }

    public function test_publica_el_saldo_persistido_tras_un_uso_parcial(): void
    {
        $this->autenticar(self::PERMISO);
        $tarjeta = $this->tarjeta();

        DB::transaction(function () use ($tarjeta): void {
            $bloqueada = GiftCard::query()->lockForUpdate()->findOrFail($tarjeta->id);
            app(GiftCardService::class)->descontarSaldoConTarjeta($bloqueada, 25.75);
        });

        $this->consultar($tarjeta->codigo)->assertOk()
            ->assertJsonPath('data.saldo', '74.25')
            ->assertJsonPath('data.utilizable', true);
    }

    public function test_publica_solo_los_cuatro_datos_de_cobro_sin_cliente_ni_historial(): void
    {
        $this->autenticar(self::PERMISO);
        $tarjeta = $this->tarjeta(['fecha_expiracion' => null]);
        $this->assertNotNull($tarjeta->cliente_id);

        $this->consultar($tarjeta->codigo)->assertOk()->assertExactJson(['data' => [
            'saldo' => '100.00',
            'estado' => 'activa',
            'fecha_vencimiento' => null,
            'utilizable' => true,
        ]]);
    }

    public function test_informa_que_la_tarjeta_sin_saldo_no_es_utilizable(): void
    {
        $this->autenticar(self::PERMISO);
        $tarjeta = $this->tarjeta(['estado' => 'usada', 'saldo_actual' => 0, 'fecha_expiracion' => null]);

        $this->consultar($tarjeta->codigo)->assertOk()
            ->assertExactJson(['data' => [
                'saldo' => '0.00',
                'estado' => 'usada',
                'fecha_vencimiento' => null,
                'utilizable' => false,
            ]]);
    }

    public function test_el_limite_por_usuario_corta_la_undecima_consulta_aunque_cambie_el_codigo(): void
    {
        $this->autenticar(self::PERMISO);

        for ($intento = 1; $intento <= 10; $intento++) {
            $this->consultar('GC-FALTANTE-'.$intento);
        }

        $this->consultar('GC-FALTANTE-11')->assertTooManyRequests();
    }

    public function test_el_seeder_asigna_el_permiso_a_admin_y_vendedor(): void
    {
        $this->seed(NucleoRolesPermisosSeeder::class);

        foreach (['admin', 'vendedor'] as $nombre) {
            $rol = Rol::query()->whereNull('tenant_id')->where('nombre', $nombre)->sole();
            $this->assertTrue($rol->permisos()->where('nombre', self::PERMISO)->exists());
        }
    }

    private function autenticar(string $nombre): void
    {
        $usuario = Usuario::factory()->create(['tenant_id' => $this->tenant->id]);
        $rol = Rol::factory()->create(['tenant_id' => $this->tenant->id]);
        $permiso = Permiso::firstOrCreate(
            ['nombre' => $nombre],
            ['modulo' => 'gift_cards', 'accion' => explode('.', $nombre)[1]],
        );
        $rol->permisos()->attach($permiso);
        $usuario->roles()->attach($rol);
        $this->actingAs($usuario);
    }

    /** @param array<string, mixed> $atributos */
    private function tarjeta(array $atributos = []): GiftCard
    {
        return GiftCard::factory()->create(['tenant_id' => $this->tenant->id, ...$atributos]);
    }

    private function consultar(string $codigo): TestResponse
    {
        return $this->getJson('/api/v1/gift-cards/saldo?'.http_build_query(['codigo' => $codigo]));
    }
}
