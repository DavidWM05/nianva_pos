<?php

declare(strict_types=1);

namespace Tests\Feature\Inventario;

use App\Aplicacion\Inventario\RegistrarCompra;
use App\Modules\Inventario\Dtos\CompraDto;
use App\Modules\Inventario\Dtos\DatosLote;
use App\Modules\Inventario\Dtos\LineaCompraDto;
use App\Modules\Inventario\Models\InventarioStock;
use App\Modules\Nucleo\Models\Permiso;
use App\Modules\Nucleo\Models\Rol;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Tenant;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Services\FuenteConcesion;
use App\Modules\Nucleo\Services\FuenteConcesionLocal;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\Support\PreparaArq04b;
use Tests\TestCase;

final class TraspasoInventarioTest extends TestCase
{
    use PreparaArq04b, RefreshDatabase;

    private const URL = '/api/v1/inventario/traspasos';

    public function test_envia_y_recibe_con_costo_del_envio_y_promedio_del_destino(): void
    {
        [$datos, $receptor] = $this->preparar();
        $datos['stock']->update(['costo_promedio' => '4.00']);
        $destino = InventarioStock::factory()->create([
            'variante_id' => $datos['variante']->id, 'sucursal_id' => $receptor->sucursal_id,
            'stock_actual' => 2, 'costo_promedio' => '10.00',
        ]);
        $id = $this->enviar($datos, $receptor, 4)->assertCreated()
            ->assertJsonPath('data.estado', 'en_transito')
            ->assertJsonPath('data.lineas.0.costo_unitario', '4.00')->json('data.id');
        $this->assertSame(6, $datos['stock']->refresh()->stock_actual);
        $this->assertSame(2, $destino->refresh()->stock_actual);
        $datos['stock']->update(['costo_promedio' => '20.00']);
        $this->actingAs($receptor)->postJson(self::URL.'/'.$id.'/recibir', $this->lineas($datos, 4), $this->llave())
            ->assertOk()->assertJsonPath('data.estado', 'recibido');
        $this->assertSame(6, $destino->refresh()->stock_actual);
        $this->assertSame('6.00', $destino->costo_promedio);
        $this->assertDatabaseHas('kardex', ['sucursal_id' => $receptor->sucursal_id, 'motivo' => 'traspaso', 'tipo' => 'entrada', 'cantidad' => 4]);
    }

    public function test_recibe_un_faltante_y_rechaza_el_segundo_intento_con_otra_llave(): void
    {
        [$datos, $receptor] = $this->preparar();
        $id = $this->enviar($datos, $receptor, 4)->assertCreated()->json('data.id');
        $ruta = self::URL.'/'.$id.'/recibir';
        $this->actingAs($receptor)->postJson($ruta, $this->lineas($datos, 5), $this->llave())
            ->assertUnprocessable()->assertJsonPath('error_code', 'recepcion_excede_envio');
        $llave = $this->llave();
        $respuesta = $this->postJson($ruta, $this->lineas($datos, 2), $llave)
            ->assertOk()->assertJsonPath('data.lineas.0.cantidad_faltante', '2.000')->json();
        $this->postJson($ruta, $this->lineas($datos, 2), $llave)->assertOk()->assertExactJson($respuesta);
        $this->postJson($ruta, $this->lineas($datos, 2), $this->llave())
            ->assertUnprocessable()->assertJsonPath('error_code', 'traspaso_no_recibible');
        $this->assertDatabaseHas('inventario_stock', ['sucursal_id' => $receptor->sucursal_id, 'variante_id' => $datos['variante']->id, 'stock_actual' => 2]);
    }

    public function test_los_lotes_salen_fefo_y_al_cancelar_regresan_al_lote_original(): void
    {
        [$datos, $receptor] = $this->preparar(0);
        $this->travelTo(now()->setDate(2026, 12, 7)->setTime(12, 0));
        $datos['producto']->update(['maneja_lotes' => true]);
        app(RegistrarCompra::class)->ejecutar(new CompraDto($datos['proveedor']->id, null, [
            new LineaCompraDto($datos['variante']->id, 5, 10, new DatosLote('CADUCADO', '2026-12-06', 'dia')),
            new LineaCompraDto($datos['variante']->id, 4, 10, new DatosLote('VIGENTE', '2026-12-10', 'dia')),
        ]), $datos['usuario']);
        $id = $this->enviar($datos, $receptor, 3)->assertCreated()
            ->assertJsonPath('data.lineas.0.lotes.0.codigo', 'VIGENTE')->json('data.id');
        $this->assertDatabaseHas('inventario_lotes', ['codigo' => 'VIGENTE', 'cantidad' => 1]);
        $this->postJson(self::URL.'/'.$id.'/cancelar', [], $this->llave())
            ->assertOk()->assertJsonPath('data.estado', 'cancelado');
        $this->assertDatabaseHas('inventario_lotes', ['codigo' => 'VIGENTE', 'cantidad' => 4]);
        $this->assertSame(9, $datos['stock']->refresh()->stock_actual);
    }

    public function test_sucursal_ajena_no_ve_ni_recibe_el_traspaso(): void
    {
        [$datos, $receptor, $rol] = $this->preparar();
        $id = $this->enviar($datos, $receptor, 1)->assertCreated()->json('data.id');
        $tercera = Sucursal::factory()->for($datos['tenant'])->create();
        $ajeno = Usuario::factory()->for($datos['tenant'])->for($tercera)->create();
        $ajeno->roles()->attach($rol);
        $this->actingAs($ajeno)->getJson(self::URL.'/'.$id)->assertNotFound();
        $this->getJson(self::URL)->assertOk()->assertJsonCount(0, 'data');
        $this->postJson(self::URL.'/'.$id.'/recibir', $this->lineas($datos, 1), $this->llave())->assertNotFound();
        $this->actingAs($datos['usuario'])->postJson(self::URL.'/'.$id.'/recibir', $this->lineas($datos, 1), $this->llave())->assertNotFound();
    }

    public function test_rechaza_traspasar_a_la_misma_sucursal(): void
    {
        [$datos] = $this->preparar();
        $this->enviar($datos, $datos['usuario'], 1)
            ->assertUnprocessable()->assertJsonPath('error_code', 'traspaso_misma_sucursal');
    }

    public function test_los_lotes_recibidos_conservan_codigo_y_fecha_y_cancelar_un_recibido_falla(): void
    {
        [$datos, $receptor] = $this->preparar(0);
        $this->travelTo(now()->setDate(2026, 12, 7)->setTime(12, 0));
        $datos['producto']->update(['maneja_lotes' => true]);
        app(RegistrarCompra::class)->ejecutar(new CompraDto($datos['proveedor']->id, null, [
            new LineaCompraDto($datos['variante']->id, 2, 10, new DatosLote('LOTE-PRIMERO', '2026-12-10', 'dia')),
            new LineaCompraDto($datos['variante']->id, 3, 10, new DatosLote('LOTE-SEGUNDO', '2026-12-11', 'dia')),
        ]), $datos['usuario']);
        $id = $this->enviar($datos, $receptor, 4)->assertCreated()->json('data.id');
        $this->actingAs($receptor)->postJson(self::URL.'/'.$id.'/recibir', $this->lineas($datos, 3), $this->llave())
            ->assertOk()->assertJsonPath('data.lineas.0.cantidad_faltante', '1.000')
            ->assertJsonPath('data.lineas.0.valor_faltante', '10.00');
        $this->assertDatabaseHas('inventario_lotes', [
            'sucursal_id' => $receptor->sucursal_id, 'codigo' => 'LOTE-PRIMERO', 'fecha_caducidad' => '2026-12-10', 'cantidad' => 2,
        ]);
        $this->assertDatabaseHas('inventario_lotes', [
            'sucursal_id' => $receptor->sucursal_id, 'codigo' => 'LOTE-SEGUNDO', 'fecha_caducidad' => '2026-12-11', 'cantidad' => 1,
        ]);
        $this->actingAs($datos['usuario'])->postJson(self::URL.'/'.$id.'/cancelar', [], $this->llave())
            ->assertUnprocessable()->assertJsonPath('error_code', 'traspaso_no_cancelable');
    }

    public function test_sin_multisucursal_rechaza_listar_y_enviar(): void
    {
        [$datos, $receptor] = $this->preparar();
        $this->app->bind(
            FuenteConcesion::class,
            FuenteConcesionLocal::class,
        );
        config(['planes.concesiones.'.$datos['tenant']->id => [
            'plan_codigo' => 'avanzado',
            'features' => ['inventario'],
            'cuotas' => ['terminales' => 2, 'sucursales' => 1],
        ]]);
        $this->enviar($datos, $receptor, 1)
            ->assertForbidden()->assertJsonPath('error_code', 'feature_no_concedida');
        $this->getJson(self::URL)->assertForbidden()->assertJsonPath('error_code', 'feature_no_concedida');
        $this->assertDatabaseCount('traspasos', 0);
    }

    public function test_el_destino_debe_ser_activo_y_del_mismo_tenant(): void
    {
        [$datos, $receptor] = $this->preparar();
        Sucursal::query()->findOrFail($receptor->sucursal_id)->update(['activo' => false]);
        $this->enviar($datos, $receptor, 1)
            ->assertUnprocessable()->assertJsonPath('error_code', 'sucursal_inactiva');
        $otroTenant = Tenant::factory()->create();
        $destinoAjeno = Sucursal::factory()->for($otroTenant)->create();
        $receptorAjeno = Usuario::factory()->for($otroTenant)->for($destinoAjeno)->create();
        $this->enviar($datos, $receptorAjeno, 1)
            ->assertUnprocessable()->assertJsonValidationErrors('sucursal_destino_id');
        $this->assertDatabaseCount('traspasos', 0);
    }

    public function test_una_recepcion_por_pieza_rechaza_fracciones(): void
    {
        [$datos, $receptor] = $this->preparar();
        $id = $this->enviar($datos, $receptor, 2)->assertCreated()->json('data.id');
        $this->actingAs($receptor)->postJson(self::URL.'/'.$id.'/recibir', $this->lineas($datos, 0.5), $this->llave())
            ->assertUnprocessable()->assertJsonValidationErrors('lineas.0.cantidad');
    }

    public function test_no_se_apagan_los_lotes_cuando_existen_en_transito(): void
    {
        [$datos, $receptor, $rol] = $this->preparar(0);
        $datos['producto']->update(['maneja_lotes' => true]);
        $rol->permisos()->attach(Permiso::firstOrCreate(
            ['nombre' => 'inventario.editar'], ['modulo' => 'inventario', 'accion' => 'editar'],
        ));
        app(RegistrarCompra::class)->ejecutar(new CompraDto($datos['proveedor']->id, null, [
            new LineaCompraDto($datos['variante']->id, 2, 10, new DatosLote('EN-CAMINO')),
        ]), $datos['usuario']);
        $this->enviar($datos, $receptor, 2)->assertCreated();

        $this->putJson('/api/v1/productos/'.$datos['producto']->id, [
            'nombre' => $datos['producto']->nombre, 'maneja_lotes' => false,
        ])->assertUnprocessable()->assertJsonPath('error_code', 'producto_con_existencia_en_lotes');
    }

    private function preparar(int $stock = 10): array
    {
        $datos = $this->negocio04b(stockInicial: $stock);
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

    private function enviar(array $datos, Usuario $receptor, int $cantidad)
    {
        return $this->actingAs($datos['usuario'])->postJson(self::URL, [
            'sucursal_destino_id' => $receptor->sucursal_id,
        ] + $this->lineas($datos, $cantidad), $this->llave());
    }

    private function lineas(array $datos, int|float $cantidad): array
    {
        return ['lineas' => [['variante_id' => $datos['variante']->id, 'cantidad' => $cantidad]]];
    }

    private function llave(): array
    {
        return ['Idempotency-Key' => (string) Str::ulid()];
    }
}
