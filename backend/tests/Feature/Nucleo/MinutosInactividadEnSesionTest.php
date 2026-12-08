<?php

declare(strict_types=1);

namespace Tests\Feature\Nucleo;

use App\Modules\Nucleo\Models\ConfiguracionSeguridad;
use App\Modules\Nucleo\Models\Tenant;
use App\Modules\Nucleo\Models\Usuario;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/** D29: la sesión publica los minutos de inactividad del negocio para el aviso previo. */
final class MinutosInactividadEnSesionTest extends TestCase
{
    use RefreshDatabase;

    public function test_la_sesion_trae_los_minutos_de_inactividad_del_negocio(): void
    {
        $tenant = Tenant::factory()->create();
        ConfiguracionSeguridad::where('tenant_id', $tenant->id)->update(['minutos_inactividad' => 45]);
        $usuario = Usuario::factory()->create(['tenant_id' => $tenant->id])->fresh();

        $this->actingAs($usuario)->getJson('/api/v1/sesion')
            ->assertOk()
            ->assertJsonPath('data.minutos_inactividad', 45);
    }

    public function test_sin_configuracion_usa_los_30_minutos_del_servidor(): void
    {
        $tenant = Tenant::factory()->create();
        ConfiguracionSeguridad::where('tenant_id', $tenant->id)->delete();
        $usuario = Usuario::factory()->create(['tenant_id' => $tenant->id])->fresh();

        $this->actingAs($usuario)->getJson('/api/v1/sesion')
            ->assertOk()
            ->assertJsonPath('data.minutos_inactividad', 30);
    }
}
