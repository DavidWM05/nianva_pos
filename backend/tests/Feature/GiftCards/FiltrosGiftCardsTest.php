<?php

namespace Tests\Feature\GiftCards;

use App\Modules\Crm\Models\Cliente;
use App\Modules\GiftCards\Models\GiftCard;
use App\Modules\Nucleo\Models\Permiso;
use App\Modules\Nucleo\Models\Rol;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Tenant;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Services\TenantContext;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FiltrosGiftCardsTest extends TestCase
{
    use RefreshDatabase;

    private function contexto(): array
    {
        $tenant = Tenant::factory()->create();
        app(TenantContext::class)->set($tenant);
        $sucursal = Sucursal::factory()->create(['tenant_id' => $tenant->id, 'nombre' => 'Centro']);
        $usuario = Usuario::factory()->create(['tenant_id' => $tenant->id, 'sucursal_id' => $sucursal->id]);
        $rol = Rol::factory()->create(['tenant_id' => $tenant->id]);
        $permiso = Permiso::firstOrCreate(['nombre' => 'gift_cards.ver'], ['modulo' => 'gift_cards', 'accion' => 'ver']);
        $rol->permisos()->attach($permiso->id);
        $usuario->roles()->attach($rol->id);
        $this->actingAs($usuario);

        return ['tenant' => $tenant, 'sucursal' => $sucursal, 'usuario' => $usuario];
    }

    private function cliente(int $tenantId, array $atributos = []): Cliente
    {
        return Cliente::factory()->create(['tenant_id' => $tenantId, ...$atributos]);
    }

    private function giftCard(int $tenantId, int $clienteId, array $atributos = []): GiftCard
    {
        return GiftCard::factory()->create([
            'tenant_id' => $tenantId,
            'cliente_id' => $clienteId,
            ...$atributos,
        ]);
    }

    public function test_gift_cards_filtra_q_estado_alcances_y_conserva_historicos(): void
    {
        $ctx = $this->contexto();
        $token = 'GC-H6C2';
        $cliente = $this->cliente($ctx['tenant']->id, ['nombre' => 'Cliente '.$token]);
        $clienteB = $this->cliente($ctx['tenant']->id, ['nombre' => 'Otro cliente']);

        $activa = $this->giftCard($ctx['tenant']->id, $cliente->id, [
            'codigo' => 'GC-'.$token,
            'saldo_inicial' => 200,
            'saldo_actual' => 200,
            'estado' => 'activa',
            'fecha_expiracion' => now()->addYear()->toDateString(),
        ]);
        $activaSinSaldo = $this->giftCard($ctx['tenant']->id, $cliente->id, [
            'codigo' => 'GC-SIN-SALDO',
            'saldo_inicial' => 100,
            'saldo_actual' => 0,
            'estado' => 'activa',
            'fecha_expiracion' => now()->addYear()->toDateString(),
        ]);
        $expirada = $this->giftCard($ctx['tenant']->id, $clienteB->id, [
            'saldo_inicial' => 100,
            'saldo_actual' => 100,
            'estado' => 'expirada',
            'fecha_expiracion' => now()->subDays(2)->toDateString(),
        ]);
        $activaVencida = $this->giftCard($ctx['tenant']->id, $clienteB->id, [
            'saldo_inicial' => 100,
            'saldo_actual' => 100,
            'estado' => 'activa',
            'fecha_expiracion' => now()->subDays(3)->toDateString(),
        ]);
        $usada = $this->giftCard($ctx['tenant']->id, $clienteB->id, [
            'saldo_inicial' => 100,
            'saldo_actual' => 0,
            'estado' => 'usada',
            'fecha_expiracion' => now()->addYear()->toDateString(),
        ]);
        $cancelada = $this->giftCard($ctx['tenant']->id, $clienteB->id, [
            'saldo_inicial' => 100,
            'saldo_actual' => 100,
            'estado' => 'cancelada',
            'fecha_expiracion' => now()->addYear()->toDateString(),
        ]);

        $this->getJson('/api/v1/gift-cards')
            ->assertOk()
            ->assertJsonCount(6, 'data')
            ->assertJsonPath('data.0.id', $cancelada->ulid);

        $this->getJson('/api/v1/gift-cards?q=GC-'.$token)
            ->assertOk()
            ->assertJsonPath('data.0.id', $activa->ulid)
            ->assertJsonPath('meta.filtros_aplicados.q', 'GC-'.$token);

        $this->getJson('/api/v1/gift-cards?q=Cliente '.$token)
            ->assertOk()
            ->assertJsonCount(2, 'data');

        $this->getJson('/api/v1/gift-cards?filtro_estado=activa')
            ->assertOk()
            ->assertJsonCount(3, 'data');

        $this->getJson('/api/v1/gift-cards?filtro_con_saldo=1')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonMissing(['id' => $activaSinSaldo->ulid]);

        $this->getJson('/api/v1/gift-cards?filtro_vencidas=1')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonMissing(['id' => $activa->ulid]);

        $this->getJson('/api/v1/gift-cards?filtro_cliente_id='.$cliente->ulid)
            ->assertOk()
            ->assertJsonCount(2, 'data');

        $this->getJson('/api/v1/gift-cards?filtro_codigo=GC-'.$token)
            ->assertOk()
            ->assertJsonPath('data.0.id', $activa->ulid);

        $this->getJson('/api/v1/gift-cards?sort_field=saldo_actual&sort_order=desc')
            ->assertOk()
            ->assertJsonPath('data.0.id', $activa->ulid);
    }

    public function test_gift_cards_cliente_ajeno_no_devuelve_filas(): void
    {
        $this->contexto();
        $otroTenant = Tenant::factory()->create();
        $clienteAjeno = $this->cliente($otroTenant->id, ['nombre' => 'Cliente ajeno gift']);

        $this->getJson('/api/v1/gift-cards?filtro_cliente_id='.$clienteAjeno->ulid)
            ->assertOk()
            ->assertJsonCount(0, 'data');
    }
}
