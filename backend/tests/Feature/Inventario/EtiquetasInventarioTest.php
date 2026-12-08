<?php

declare(strict_types=1);

namespace Tests\Feature\Inventario;

use App\Modules\Configuracion\Models\ConfiguracionTenant;
use App\Modules\Inventario\Models\Presentacion;
use App\Modules\Nucleo\Models\Permiso;
use App\Modules\Nucleo\Models\Rol;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Support\PreparaArq04b;
use Tests\TestCase;

final class EtiquetasInventarioTest extends TestCase
{
    use PreparaArq04b, RefreshDatabase;

    public function test_publica_el_precio_de_presentacion_con_iva_incluido_y_factor(): void
    {
        $datos = $this->preparar('ver');
        $variante = $datos['variante'];
        $datos['producto']->update(['precio_venta' => '12.00']);
        $variante->update(['precio_venta' => null]);
        Presentacion::factory()->create([
            'variante_id' => $variante->id, 'codigo_barras' => '0012345', 'factor' => '6.000',
        ]);
        $this->getJson('/api/v1/producto-variantes/'.$variante->id.'/presentaciones')
            ->assertOk()->assertJsonPath('data.0.codigo_barras', '0012345')
            ->assertJsonPath('data.0.precio_con_iva', '72.00');
    }

    public function test_genera_el_codigo_si_esta_habilitado_y_conserva_un_codigo_existente(): void
    {
        $datos = $this->preparar('editar');
        $variante = $datos['variante'];
        $variante->update(['codigo_barras' => null]);
        ConfiguracionTenant::query()->updateOrCreate(
            ['tenant_id' => $datos['tenant']->id], ['codigo_barras_automatico' => true],
        );
        $ruta = '/api/v1/producto-variantes/'.$variante->id;
        $codigo = $this->putJson($ruta, ['generar_codigo_barras' => true])->assertOk()->json('data.codigo_barras');
        $this->assertIsString($codigo);
        $this->assertMatchesRegularExpression('/^\d{12}$/', $codigo);
        $this->putJson($ruta, ['generar_codigo_barras' => true])->assertOk()->assertJsonPath('data.codigo_barras', $codigo);
    }

    private function preparar(string $accion): array
    {
        $datos = $this->negocio04b();
        $rol = Rol::factory()->for($datos['tenant'])->create();
        $rol->permisos()->attach(Permiso::firstOrCreate(
            ['nombre' => 'inventario.'.$accion], ['modulo' => 'inventario', 'accion' => $accion],
        ));
        $datos['usuario']->roles()->attach($rol);
        $this->actingAs($datos['usuario']);

        return $datos;
    }
}
