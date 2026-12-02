<?php

declare(strict_types=1);

namespace Tests\Feature\Configuracion;

use App\Modules\Nucleo\Models\Permiso;
use App\Modules\Nucleo\Models\Rol;
use App\Modules\Nucleo\Models\Tenant;
use App\Modules\Nucleo\Models\Usuario;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PaletaTenantTest extends TestCase
{
    use RefreshDatabase;

    private function editor(): Usuario
    {
        $tenant = Tenant::factory()->create();
        $usuario = Usuario::factory()->for($tenant)->create();
        $permiso = Permiso::firstOrCreate(['nombre' => 'configuracion.editar'], ['modulo' => 'configuracion', 'accion' => 'editar']);
        $rol = Rol::factory()->for($tenant)->create();
        $rol->permisos()->attach($permiso);
        $usuario->roles()->attach($rol);

        return $usuario->refresh();
    }

    /** @return array<string, bool|string> */
    private function datos(string $paleta): array
    {
        return [
            'moneda' => '$',
            'mostrar_rfc' => true,
            'mostrar_telefono' => true,
            'mostrar_correo' => true,
            'backup_auto' => false,
            'backup_frecuencia' => 'semanal',
            'codigo_barras_automatico' => false,
            'paleta' => $paleta,
        ];
    }

    public function test_guarda_una_paleta_predefinida(): void
    {
        $usuario = $this->editor();
        $this->actingAs($usuario)->putJson('/api/v1/configuracion', $this->datos('oceano'))
            ->assertOk()->assertJsonPath('data.paleta', 'oceano');
        $this->assertDatabaseHas('configuracion_tenant', ['tenant_id' => $usuario->tenant_id, 'paleta' => 'oceano']);
    }

    public function test_rechaza_una_paleta_fuera_del_catalogo(): void
    {
        $this->actingAs($this->editor())->putJson('/api/v1/configuracion', $this->datos('#123456'))
            ->assertUnprocessable()->assertJsonValidationErrors('paleta');
    }

    public function test_la_paleta_de_un_tenant_no_modifica_otro(): void
    {
        $primero = $this->editor();
        $segundo = $this->editor();
        $this->actingAs($primero)->putJson('/api/v1/configuracion', $this->datos('bosque'))->assertOk();
        $this->actingAs($segundo)->getJson('/api/v1/configuracion')->assertOk()->assertJsonPath('data.paleta', 'nianva');
        $this->actingAs($primero)->getJson('/api/v1/configuracion')->assertOk()->assertJsonPath('data.paleta', 'bosque');
    }

    public function test_la_sesion_publica_la_paleta_guardada(): void
    {
        $this->actingAs($this->editor())->putJson('/api/v1/configuracion', $this->datos('terracota'))->assertOk();
        $this->getJson('/api/v1/sesion')->assertOk()->assertJsonPath('data.paleta', 'terracota');
    }
}
