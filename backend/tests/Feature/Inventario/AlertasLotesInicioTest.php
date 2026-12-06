<?php

declare(strict_types=1);

namespace Tests\Feature\Inventario;

use App\Modules\Inventario\Models\InventarioLote;
use App\Modules\Nucleo\Models\Permiso;
use App\Modules\Nucleo\Models\Rol;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Usuario;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Support\PreparaArq04b;
use Tests\TestCase;

final class AlertasLotesInicioTest extends TestCase
{
    use PreparaArq04b, RefreshDatabase;

    public function test_inicio_cuenta_lotes_con_existencia_y_solo_con_permiso(): void
    {
        $this->travelTo(now()->setDate(2026, 12, 6)->setTime(12, 0));
        $datos = $this->negocio04b(stockInicial: 0);
        $rol = Rol::factory()->create(['tenant_id' => $datos['tenant']->id]);
        $datos['usuario']->roles()->attach($rol);
        foreach (['reportes.ver', 'inventario.ver'] as $clave) {
            [$modulo, $accion] = explode('.', $clave);
            $permiso = Permiso::firstOrCreate(['nombre' => $clave], ['modulo' => $modulo, 'accion' => $accion]);
            $rol->permisos()->attach($permiso);
        }
        $base = ['tenant_id' => $datos['tenant']->id, 'sucursal_id' => $datos['sucursal']->id, 'variante_id' => $datos['variante']->id];
        $otra = Sucursal::factory()->create(['tenant_id' => $datos['tenant']->id]);
        InventarioLote::factory()->create($base + ['fecha_caducidad' => '2026-12-16']);
        InventarioLote::factory()->create($base + ['fecha_caducidad' => '2026-12-16', 'cantidad' => 0]);
        InventarioLote::factory()->create($base + ['fecha_caducidad' => '2026-12-01']);
        InventarioLote::factory()->create(['sucursal_id' => $otra->id] + $base + ['fecha_caducidad' => '2026-12-16']);

        $this->actingAs($datos['usuario'])->getJson('/api/v1/inicio/resumen')
            ->assertOk()->assertJsonPath('data.lotes_por_caducar', 1);

        $sinInventario = Rol::factory()->create(['tenant_id' => $datos['tenant']->id]);
        $sinInventario->permisos()->attach(Permiso::where('nombre', 'reportes.ver')->sole());
        $otro = Usuario::factory()->create([
            'tenant_id' => $datos['tenant']->id, 'sucursal_id' => $datos['sucursal']->id,
        ]);
        $otro->roles()->attach($sinInventario);
        $this->actingAs($otro)->getJson('/api/v1/inicio/resumen')
            ->assertOk()->assertJsonMissingPath('data.lotes_por_caducar');
    }
}
