<?php

declare(strict_types=1);

namespace Tests\Feature\Configuracion;

use App\Modules\Configuracion\Models\ConfiguracionTenant;
use App\Modules\Inventario\Models\Atributo;
use App\Modules\Nucleo\Models\MetodoPago;
use App\Modules\Nucleo\Models\Permiso;
use App\Modules\Nucleo\Models\Rol;
use App\Modules\Nucleo\Models\Terminal;
use App\Modules\Nucleo\Models\Usuario;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class ConfiguracionTpvTest extends TestCase
{
    use RefreshDatabase;

    private const NEGOCIO = '/api/v1/configuracion/tpv';

    private Usuario $usuario;

    protected function setUp(): void
    {
        parent::setUp();
        $this->usuario = Usuario::factory()->create();
        $rol = Rol::factory()->create(['tenant_id' => $this->usuario->tenant_id]);
        foreach (['configuracion.ver', 'configuracion.editar', 'terminales.administrar'] as $nombre) {
            [$modulo, $accion] = explode('.', $nombre);
            $rol->permisos()->attach(Permiso::firstOrCreate(['nombre' => $nombre], [
                'modulo' => $modulo,
                'accion' => $accion,
            ]));
        }
        $this->usuario->roles()->attach($rol);
        $this->actingAs($this->usuario->refresh());
    }

    private function terminal(): Terminal
    {
        return Terminal::factory()->create([
            'tenant_id' => $this->usuario->tenant_id,
            'sucursal_id' => $this->usuario->sucursal_id,
        ]);
    }

    private function ruta(Terminal $terminal): string
    {
        return "/api/v1/terminales/{$terminal->id}/configuracion-tpv";
    }

    public function test_el_bloqueo_automatico_hereda_y_cero_lo_apaga_en_terminal(): void
    {
        $terminal = $this->terminal();
        $ruta = $this->ruta($terminal);
        $this->getJson($ruta)->assertOk()
            ->assertJsonPath('data.minutos_bloqueo', null)
            ->assertJsonPath('data.origen.minutos_bloqueo', 'giro');
        $this->putJson(self::NEGOCIO, ['minutos_bloqueo' => 5])->assertOk();
        $this->getJson($ruta)->assertOk()
            ->assertJsonPath('data.minutos_bloqueo', 5)
            ->assertJsonPath('data.origen.minutos_bloqueo', 'negocio');
        $this->putJson($ruta, ['minutos_bloqueo' => 0])->assertOk()
            ->assertJsonPath('data.minutos_bloqueo', 0)
            ->assertJsonPath('data.origen.minutos_bloqueo', 'terminal');
        $this->putJson($ruta, ['minutos_bloqueo' => null])->assertOk()
            ->assertJsonPath('data.minutos_bloqueo', 5);
    }

    public function test_el_bloqueo_automatico_debe_ser_menor_que_la_expiracion_y_no_superar_60(): void
    {
        foreach ([-1, 30, 61] as $minutos) {
            $this->putJson(self::NEGOCIO, ['minutos_bloqueo' => $minutos])
                ->assertUnprocessable()
                ->assertJsonValidationErrors('minutos_bloqueo');
        }
    }

    public function test_resuelve_origenes_false_explicito_y_null_heredado(): void
    {
        $ruta = $this->ruta($this->terminal());
        $this->getJson(self::NEGOCIO)->assertOk()
            ->assertJsonPath('data.perfil_operativo', 'general')
            ->assertJsonPath('data.origen.perfil_operativo', 'giro');
        $this->putJson(self::NEGOCIO, ['mostrar_imagenes' => true, 'ancho_carrito' => 40])->assertOk();
        $this->putJson($ruta, ['mostrar_imagenes' => false, 'ancho_carrito' => null])->assertOk()
            ->assertJsonPath('data.mostrar_imagenes', false)
            ->assertJsonPath('data.origen.mostrar_imagenes', 'terminal')
            ->assertJsonPath('data.ancho_carrito', 40)
            ->assertJsonPath('data.origen.ancho_carrito', 'negocio');
        $this->putJson($ruta, ['mostrar_imagenes' => null])->assertOk()
            ->assertJsonPath('data.mostrar_imagenes', true)
            ->assertJsonPath('data.origen.mostrar_imagenes', 'negocio');
    }

    public function test_conserva_orden_de_listas_distingue_vacia_y_restaura_herencia(): void
    {
        $ruta = $this->ruta($this->terminal());
        $this->putJson(self::NEGOCIO, ['herramientas' => ['bloqueo', 'caja']])->assertOk();
        $this->getJson($ruta)->assertOk()->assertJsonPath('data.herramientas', ['bloqueo', 'caja']);
        $this->putJson($ruta, ['herramientas' => []])->assertOk()
            ->assertJsonPath('data.herramientas', [])
            ->assertJsonPath('data.origen.herramientas', 'terminal');
        $this->deleteJson($ruta)->assertNoContent();
        $this->getJson($ruta)->assertOk()
            ->assertJsonPath('data.herramientas', ['bloqueo', 'caja'])
            ->assertJsonPath('data.origen.herramientas', 'negocio');
    }

    public function test_separa_los_negocios_y_oculta_terminales_ajenas(): void
    {
        $ruta = $this->ruta($this->terminal());
        $otro = Usuario::factory()->create();
        $this->putJson(self::NEGOCIO, ['ancho_carrito' => 44])->assertOk();
        $rol = Rol::factory()->create(['tenant_id' => $otro->tenant_id]);
        $rol->permisos()->attach(Permiso::query()->whereIn('nombre', ['configuracion.ver', 'terminales.administrar'])->pluck('id'));
        $otro->roles()->attach($rol);
        $this->actingAs($otro->refresh());
        $this->getJson(self::NEGOCIO)->assertOk()->assertJsonPath('data.origen.ancho_carrito', 'giro');
        $this->getJson($ruta)->assertNotFound();
        $this->putJson($ruta, ['ancho_carrito' => 28])->assertNotFound();
        $this->deleteJson($ruta)->assertNotFound();
    }

    public function test_exige_permiso_en_cada_ruta(): void
    {
        $terminal = $this->terminal();
        $ruta = $this->ruta($terminal);
        $this->actingAs(Usuario::factory()->create(['tenant_id' => $terminal->tenant_id, 'sucursal_id' => $terminal->sucursal_id]));
        $this->getJson(self::NEGOCIO)->assertForbidden();
        $this->putJson(self::NEGOCIO)->assertForbidden();
        $this->getJson($ruta)->assertForbidden();
        $this->putJson($ruta)->assertForbidden();
        $this->deleteJson($ruta)->assertForbidden();
        $this->postJson($ruta.'/copiar', ['terminal_origen_id' => $terminal->id])->assertForbidden();
    }

    public function test_valida_enums_rango_y_referencias_del_negocio(): void
    {
        $metodo = MetodoPago::factory()->create(['tenant_id' => $this->usuario->tenant_id, 'activo' => false]);
        $ajeno = MetodoPago::factory()->create();
        $atributo = Atributo::factory()->create();
        $this->putJson(self::NEGOCIO, [
            'perfil_operativo' => 'desconocido',
            'vista_catalogo' => 'desconocida',
            'densidad' => 'desconocida',
            'formato_impresion' => 'desconocido',
            'ancho_carrito' => 45,
            'metodo_pago_predeterminado_id' => $metodo->id,
            'atributos_visibles' => [$atributo->id],
        ])->assertUnprocessable()->assertJsonValidationErrors([
            'perfil_operativo', 'vista_catalogo', 'densidad', 'formato_impresion',
            'ancho_carrito', 'metodo_pago_predeterminado_id', 'atributos_visibles.0',
        ]);
        $this->putJson(self::NEGOCIO, ['metodo_pago_predeterminado_id' => $ajeno->id])
            ->assertUnprocessable()->assertJsonValidationErrors('metodo_pago_predeterminado_id');
    }

    public function test_borrar_atributo_y_desactivar_metodo_no_rompen_lectura(): void
    {
        $tenant = $this->usuario->tenant_id;
        $atributo = Atributo::factory()->create(['tenant_id' => $tenant]);
        $metodo = MetodoPago::factory()->create(['tenant_id' => $tenant, 'activo' => true]);
        $this->putJson(self::NEGOCIO, [
            'atributos_visibles' => [$atributo->id],
            'metodo_pago_predeterminado_id' => $metodo->id,
        ])->assertOk()->assertJsonPath('data.atributos_visibles', [$atributo->id]);
        $atributo->delete();
        $metodo->update(['activo' => false]);
        $this->getJson(self::NEGOCIO)->assertOk()
            ->assertJsonPath('data.atributos_visibles', [])
            ->assertJsonPath('data.metodo_pago_predeterminado_id', null);
    }

    public function test_copia_solo_personalizacion_entre_terminales_del_negocio(): void
    {
        $origen = $this->terminal();
        $destino = $this->terminal();
        $otro = Usuario::factory()->create();
        $ajena = Terminal::factory()->create([
            'tenant_id' => $otro->tenant_id,
            'sucursal_id' => $otro->sucursal_id,
        ]);
        $ruta = $this->ruta($destino);
        $this->putJson($this->ruta($origen), ['modo_tactil' => false, 'herramientas' => []])->assertOk();
        $this->putJson($ruta, ['ancho_carrito' => 44])->assertOk();
        $this->postJson($ruta.'/copiar', ['terminal_origen_id' => $origen->id])->assertOk()
            ->assertJsonPath('data.modo_tactil', false)
            ->assertJsonPath('data.herramientas', [])
            ->assertJsonPath('data.origen.ancho_carrito', 'giro');
        $this->postJson($ruta.'/copiar', ['terminal_origen_id' => $ajena->id])->assertNotFound();
    }

    public function test_la_sesion_sin_terminal_publica_la_configuracion_del_negocio_sin_origen(): void
    {
        $this->putJson(self::NEGOCIO, ['ancho_carrito' => 42])->assertOk();
        $this->getJson('/api/v1/sesion')->assertOk()->assertJsonPath('data.tpv.ancho_carrito', 42)
            ->assertJsonMissingPath('data.tpv.origen');
    }

    public function test_la_sesion_con_terminal_publica_su_configuracion_efectiva(): void
    {
        $terminal = $this->terminal();
        $this->putJson($this->ruta($terminal), ['ancho_carrito' => 43])->assertOk();
        config(['sanctum.stateful' => ['localhost:4200']]);
        $this->withHeader('Referer', 'http://localhost:4200/')
            ->putJson('/api/v1/sesion/terminal', ['terminal_id' => $terminal->id])->assertNoContent();
        $this->withCredentials()->withCookie(session()->getName(), session()->getId());
        $this->getJson('/api/v1/sesion')->assertOk()->assertJsonPath('data.tpv.ancho_carrito', 43)
            ->assertJsonMissingPath('data.tpv.origen');
    }

    public function test_el_giro_solo_cambia_lo_heredado_y_leer_no_siembra_catalogos(): void
    {
        $tenant = $this->usuario->tenant_id;
        $terminal = $this->terminal();
        $ruta = $this->ruta($terminal);
        $this->putJson(self::NEGOCIO, ['mostrar_imagenes' => false])->assertOk();
        $this->putJson($ruta, ['densidad' => 'comoda'])->assertOk();
        $antes = collect(['atributos', 'categorias', 'productos', 'unidades_medida'])
            ->mapWithKeys(fn (string $tabla): array => [$tabla => DB::table($tabla)->where('tenant_id', $tenant)->count()]);

        ConfiguracionTenant::sinTenant()->where('tenant_id', $tenant)->update(['perfil_giro' => 'abarrotes']);

        $this->getJson($ruta)->assertOk()
            ->assertJsonPath('data.perfil_operativo', 'rapida')
            ->assertJsonPath('data.vista_catalogo', 'express')
            ->assertJsonPath('data.origen.vista_catalogo', 'giro')
            ->assertJsonPath('data.mostrar_imagenes', false)
            ->assertJsonPath('data.origen.mostrar_imagenes', 'negocio')
            ->assertJsonPath('data.densidad', 'comoda')
            ->assertJsonPath('data.origen.densidad', 'terminal');
        foreach ($antes as $tabla => $cantidad) {
            $this->assertSame($cantidad, DB::table($tabla)->where('tenant_id', $tenant)->count());
        }
    }
}
