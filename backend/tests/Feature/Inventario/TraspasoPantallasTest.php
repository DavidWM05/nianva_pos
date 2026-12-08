<?php

declare(strict_types=1);

namespace Tests\Feature\Inventario;

use App\Modules\Inventario\Models\InventarioStock;
use App\Modules\Inventario\Models\Traspaso;
use App\Modules\Nucleo\Models\Permiso;
use App\Modules\Nucleo\Models\Rol;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Tenant;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Services\FuenteConcesion;
use App\Modules\Nucleo\Services\FuenteConcesionLocal;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Illuminate\Testing\TestResponse;
use Tests\Support\PreparaArq04b;
use Tests\TestCase;

/**
 * C4: lo que las pantallas de traspasos leen del servidor. Los nombres del documento, las
 * sucursales que se pueden elegir, la foto para la remisión y la tarjeta «Traspasos por recibir»
 * del Inicio.
 */
final class TraspasoPantallasTest extends TestCase
{
    use PreparaArq04b, RefreshDatabase;

    private const URL = '/api/v1/inventario/traspasos';

    public function test_el_detalle_y_el_listado_publican_los_nombres_de_sucursales_productos_y_usuarios(): void
    {
        [$datos, $receptor] = $this->preparar();
        $datos['usuario']->update(['nombre' => 'Elena', 'apellido' => 'Envía']);
        $receptor->update(['nombre' => 'Raúl', 'apellido' => 'Recibe']);
        $datos['sucursal']->update(['nombre' => 'Centro']);
        Sucursal::query()->findOrFail($receptor->sucursal_id)->update(['nombre' => 'Norte']);
        $datos['producto']->update(['nombre' => 'Agua 1L']);
        $datos['variante']->update(['codigo_barras' => '7501234567890']);
        $datos['stock']->update(['costo_promedio' => '4.50']);
        $id = $this->enviar($datos, $receptor, 3)->assertCreated()
            ->assertJsonPath('data.valor_faltante', null)
            ->assertJsonPath('data.sucursal_origen_nombre', 'Centro')
            ->assertJsonPath('data.sucursal_destino_nombre', 'Norte')
            ->assertJsonPath('data.enviado_por_nombre', 'Elena Envía')
            ->assertJsonPath('data.recibido_por_nombre', null)
            ->assertJsonPath('data.lineas.0.producto_nombre', 'Agua 1L')
            ->assertJsonPath('data.lineas.0.variante_nombre', null)
            ->assertJsonPath('data.lineas.0.codigo_barras', '7501234567890')
            ->json('data.id');

        $this->actingAs($receptor)->postJson(self::URL.'/'.$id.'/recibir', $this->lineas($datos, 2), $this->llave())
            ->assertOk()->assertJsonPath('data.recibido_por_nombre', 'Raúl Recibe')
            ->assertJsonPath('data.valor_faltante', '4.50');

        $this->actingAs($receptor)->getJson(self::URL)->assertOk()
            ->assertJsonPath('data.0.sucursal_origen_nombre', 'Centro')
            ->assertJsonPath('data.0.sucursal_destino_nombre', 'Norte')
            ->assertJsonPath('data.0.recibido_por_nombre', 'Raúl Recibe');
    }

    public function test_las_sucursales_para_elegir_son_las_activas_del_tenant_ordenadas_por_nombre(): void
    {
        [$datos, $receptor] = $this->preparar();
        $datos['sucursal']->update(['nombre' => 'Centro']);
        Sucursal::query()->findOrFail($receptor->sucursal_id)->update(['nombre' => 'Bodega']);
        Sucursal::factory()->for($datos['tenant'])->create(['nombre' => 'Apagada', 'activo' => false]);
        Sucursal::factory()->for(Tenant::factory()->create())->create(['nombre' => 'Ajena']);

        $this->actingAs($datos['usuario'])->getJson(self::URL.'/sucursales')->assertOk()
            ->assertExactJson(['data' => [
                ['id' => $receptor->sucursal_id, 'nombre' => 'Bodega'],
                ['id' => $datos['sucursal']->id, 'nombre' => 'Centro'],
            ]]);
    }

    public function test_el_impreso_lleva_el_encabezado_de_la_sucursal_de_origen_y_el_traspaso_detallado(): void
    {
        [$datos, $receptor] = $this->preparar();
        $datos['sucursal']->update(['nombre' => 'Centro']);
        $datos['usuario']->update(['nombre' => 'Elena', 'apellido' => 'Envía']);
        $id = $this->enviar($datos, $receptor, 3)->assertCreated()->json('data.id');
        $folio = Traspaso::query()->where('ulid', $id)->value('folio');

        $this->actingAs($receptor)->getJson(self::URL.'/'.$id.'/impreso')->assertOk()
            ->assertJsonPath('data.encabezado.sucursal', 'Centro')
            ->assertJsonPath('data.encabezado.folio', $folio)
            ->assertJsonPath('data.encabezado.usuario', 'Elena Envía')
            ->assertJsonPath('data.traspaso.id', $id)
            ->assertJsonPath('data.traspaso.lineas.0.cantidad_enviada', '3.000')
            ->assertJsonStructure(['data' => ['encabezado' => ['empresa', 'fecha'], 'pie' => ['mensaje_ticket']]]);

        $tercera = Sucursal::factory()->for($datos['tenant'])->create();
        $ajeno = Usuario::factory()->for($datos['tenant'])->for($tercera)->create();
        $ajeno->roles()->attach($datos['usuario']->roles()->first());
        $this->actingAs($ajeno)->getJson(self::URL.'/'.$id.'/impreso')->assertNotFound();
    }

    public function test_inicio_cuenta_los_traspasos_en_transito_hacia_la_sucursal_del_usuario(): void
    {
        [$datos, $receptor, $rol] = $this->preparar();
        $rol->permisos()->attach(Permiso::firstOrCreate(['nombre' => 'reportes.ver'], ['modulo' => 'reportes', 'accion' => 'ver']));
        $this->enviar($datos, $receptor, 1)->assertCreated();
        $this->enviar($datos, $receptor, 1)->assertCreated();
        $recibido = $this->enviar($datos, $receptor, 1)->assertCreated()->json('data.id');
        $this->actingAs($receptor)->postJson(self::URL.'/'.$recibido.'/recibir', $this->lineas($datos, 1), $this->llave())->assertOk();
        // Uno que sale del receptor hacia el origen no se cuenta en su tarjeta.
        $this->enviarDesde($receptor, $datos['sucursal']->id, $datos)->assertCreated();
        // Otro tenant con un traspaso en tránsito no se mezcla.
        Traspaso::factory()->create(['tenant_id' => Tenant::factory()->create()->id, 'estado' => 'en_transito']);

        $this->actingAs($receptor)->getJson('/api/v1/inicio/resumen')->assertOk()
            ->assertJsonPath('data.traspasos_por_recibir', 2);
        $this->actingAs($datos['usuario'])->getJson('/api/v1/inicio/resumen')->assertOk()
            ->assertJsonPath('data.traspasos_por_recibir', 1);
    }

    public function test_inicio_omite_la_tarjeta_sin_permiso_de_recibir_o_sin_multisucursal(): void
    {
        [$datos, $receptor] = $this->preparar();
        $this->enviar($datos, $receptor, 1)->assertCreated();
        $soloVer = Rol::factory()->for($datos['tenant'])->create();
        foreach (['reportes.ver', 'inventario.ver'] as $clave) {
            [$modulo, $accion] = explode('.', $clave);
            $soloVer->permisos()->attach(Permiso::firstOrCreate(['nombre' => $clave], ['modulo' => $modulo, 'accion' => $accion]));
        }
        $sinRecibir = Usuario::factory()->for($datos['tenant'])->create(['sucursal_id' => $receptor->sucursal_id]);
        $sinRecibir->roles()->attach($soloVer);
        $this->actingAs($sinRecibir)->getJson('/api/v1/inicio/resumen')->assertOk()
            ->assertJsonMissingPath('data.traspasos_por_recibir');

        $receptor->roles()->attach($soloVer);
        $this->app->bind(FuenteConcesion::class, FuenteConcesionLocal::class);
        config(['planes.concesiones.'.$datos['tenant']->id => [
            'plan_codigo' => 'avanzado',
            'features' => ['inventario', 'reportes'],
            'cuotas' => ['terminales' => 2, 'sucursales' => 1],
        ]]);
        $this->actingAs($receptor)->getJson('/api/v1/inicio/resumen')->assertOk()
            ->assertJsonMissingPath('data.traspasos_por_recibir');
    }

    /** @return array{0: array<string, mixed>, 1: Usuario, 2: Rol} */
    private function preparar(): array
    {
        $datos = $this->negocio04b(stockInicial: 10);
        $sucursal = Sucursal::factory()->for($datos['tenant'])->create();
        $receptor = Usuario::factory()->for($datos['tenant'])->for($sucursal)->create();
        $rol = Rol::factory()->for($datos['tenant'])->create();
        foreach (['ver', 'traspasar', 'recibir_traspaso'] as $accion) {
            $rol->permisos()->attach(Permiso::firstOrCreate(
                ['nombre' => 'inventario.'.$accion], ['modulo' => 'inventario', 'accion' => $accion],
            ));
        }
        $datos['usuario']->roles()->attach($rol);
        $receptor->roles()->attach($rol);

        return [$datos, $receptor, $rol];
    }

    /** @param array<string, mixed> $datos */
    private function enviar(array $datos, Usuario $receptor, int $cantidad): TestResponse
    {
        return $this->actingAs($datos['usuario'])->postJson(self::URL, [
            'sucursal_destino_id' => $receptor->sucursal_id,
        ] + $this->lineas($datos, $cantidad), $this->llave());
    }

    /** @param array<string, mixed> $datos */
    private function enviarDesde(Usuario $emisor, int $destino, array $datos): TestResponse
    {
        InventarioStock::query()->updateOrCreate(
            ['sucursal_id' => $emisor->sucursal_id, 'variante_id' => $datos['variante']->id], ['stock_actual' => 5],
        );

        return $this->actingAs($emisor)->postJson(self::URL, ['sucursal_destino_id' => $destino] + $this->lineas($datos, 1), $this->llave());
    }

    /** @param array<string, mixed> $datos */
    private function lineas(array $datos, int $cantidad): array
    {
        return ['lineas' => [['variante_id' => $datos['variante']->id, 'cantidad' => $cantidad]]];
    }

    /** @return array<string, string> */
    private function llave(): array
    {
        return ['Idempotency-Key' => (string) Str::ulid()];
    }
}
