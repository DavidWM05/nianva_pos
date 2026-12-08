<?php

declare(strict_types=1);

namespace Tests\Feature\Inventario;

use App\Modules\Apartados\Models\Apartado;
use App\Modules\Apartados\Models\ApartadoDetalle;
use App\Modules\Inventario\Models\InventarioLote;
use App\Modules\Inventario\Models\InventarioStock;
use App\Modules\Inventario\Models\Kardex;
use App\Modules\Inventario\Models\Producto;
use App\Modules\Inventario\Models\ProductoVariante;
use App\Modules\Metricas\Services\ExistenciasMetricas;
use App\Modules\Metricas\Valores\ContextoMetricas;
use App\Modules\Metricas\Valores\PeriodoMetricas;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Support\AccionSupervisor;
use DateTimeZone;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Support\AutorizaOperaciones;
use Tests\Support\PreparaNegocio;
use Tests\TestCase;

final class ProductoServicioTest extends TestCase
{
    use AutorizaOperaciones;
    use PreparaNegocio;
    use RefreshDatabase;

    public function test_exige_costo_al_dar_de_alta_un_servicio_y_acepta_cero_explicito_hasta_el_cobro(): void
    {
        $this->prepararNegocio(['inventario.crear', 'ventas.crear']);
        $this->actingAs($this->usuario);
        $this->seleccionarTerminalDeCaja();
        $datos = ['nombre' => 'Servicio con costo explícito', 'tipo' => 'servicio', 'precio_venta' => 40];

        $this->postJson('/api/v1/productos', $datos)
            ->assertUnprocessable()->assertJsonValidationErrors('precio_compra');
        $id = $this->postJson('/api/v1/productos', $datos + ['precio_compra' => 0])
            ->assertCreated()->assertJsonPath('data.precio_compra', '0.00')->json('data.id');
        $variante = $this->postJson('/api/v1/productos/'.$id.'/variantes', [])
            ->assertCreated()->json('data.id');

        $this->postJson('/api/v1/ventas', $this->payloadVenta([
            'items' => [['variante_id' => $variante, 'cantidad' => 1]],
            'pagos' => [['metodo_pago_id' => $this->metodoPago->id, 'monto' => 40]],
        ]))->assertCreated();
        $this->assertDatabaseHas('venta_detalles', ['variante_id' => $variante, 'costo_unitario' => 0]);
        $this->assertDatabaseMissing('inventario_stock', ['variante_id' => $variante]);
    }

    public function test_el_alta_admite_servicio_y_conserva_el_tipo_inventariable_por_defecto(): void
    {
        $this->prepararNegocio(['inventario.crear']);
        $this->actingAs($this->usuario);

        $this->postJson('/api/v1/productos', [
            'nombre' => 'Copias',
            'precio_compra' => 1,
            'tipo' => 'servicio',
        ])->assertCreated()->assertJsonPath('data.tipo', 'servicio');

        $this->postJson('/api/v1/productos', [
            'nombre' => 'Papel',
            'precio_compra' => 1,
        ])->assertCreated()->assertJsonPath('data.tipo', 'inventariable');
    }

    public function test_permite_cambiar_el_tipo_sin_existencia(): void
    {
        $this->prepararNegocio(['inventario.editar']);
        $this->actingAs($this->usuario);
        $producto = Producto::factory()->create(['tenant_id' => $this->usuario->tenant_id]);

        $this->putJson('/api/v1/productos/'.$producto->id, [
            'nombre' => $producto->nombre,
            'tipo' => 'servicio',
        ])->assertOk()->assertJsonPath('data.tipo', 'servicio');

        $this->putJson('/api/v1/productos/'.$producto->id, [
            'nombre' => $producto->nombre,
            'tipo' => 'inventariable',
        ])->assertOk()->assertJsonPath('data.tipo', 'inventariable');
    }

    public function test_impide_cambiar_a_servicio_si_hay_existencia_en_otra_sucursal(): void
    {
        $this->prepararNegocio(['inventario.editar']);
        $this->actingAs($this->usuario);
        $producto = Producto::factory()->create(['tenant_id' => $this->usuario->tenant_id]);
        $variante = ProductoVariante::factory()->create(['producto_id' => $producto->id]);
        $sucursal = Sucursal::factory()->create(['tenant_id' => $this->usuario->tenant_id]);
        InventarioStock::factory()->for($variante, 'variante')->for($sucursal)->create(['stock_actual' => 2]);

        $this->putJson('/api/v1/productos/'.$producto->id, [
            'nombre' => $producto->nombre,
            'tipo' => 'servicio',
        ])->assertUnprocessable()->assertJsonPath('error_code', 'tipo_producto_no_cambiable');
    }

    public function test_un_apartado_activo_impide_cambiar_el_tipo_en_ambas_direcciones(): void
    {
        $this->prepararNegocio(['inventario.editar']);
        $this->actingAs($this->usuario);
        foreach (['inventariable' => 'servicio', 'servicio' => 'inventariable'] as $origen => $destino) {
            $producto = $this->productoApartado($origen, Apartado::factory()->create(['tenant_id' => $this->usuario->tenant_id]));
            $this->putJson('/api/v1/productos/'.$producto->id, [
                'nombre' => $producto->nombre,
                'tipo' => $destino,
            ])->assertUnprocessable()
                ->assertJsonPath('error_code', 'tipo_producto_no_cambiable')
                ->assertJsonPath('motivo', 'apartados_activos')
                ->assertJsonPath('apartados', 1);
        }
    }

    public function test_los_apartados_cerrados_permiten_cambiar_el_tipo(): void
    {
        $this->prepararNegocio(['inventario.editar']);
        $this->actingAs($this->usuario);
        foreach (['completado', 'cancelado'] as $estado) {
            $apartado = Apartado::factory()->create(['tenant_id' => $this->usuario->tenant_id, 'estado' => $estado]);
            $producto = $this->productoApartado('inventariable', $apartado);
            $this->putJson('/api/v1/productos/'.$producto->id, [
                'nombre' => $producto->nombre,
                'tipo' => 'servicio',
            ])->assertOk()->assertJsonPath('data.tipo', 'servicio');
        }
    }

    public function test_una_venta_mixta_solo_mueve_el_inventariable_y_fotografia_el_costo_del_servicio(): void
    {
        $this->prepararNegocio(['ventas.crear']);
        $this->actingAs($this->usuario);
        $this->seleccionarTerminalDeCaja();
        $servicio = $this->varianteServicio();

        $this->postJson('/api/v1/ventas', $this->payloadVenta([
            'items' => [
                ['variante_id' => $this->variante->id, 'cantidad' => 1],
                ['variante_id' => $servicio->id, 'cantidad' => 1],
            ],
            'pagos' => [['metodo_pago_id' => $this->metodoPago->id, 'monto' => 140]],
        ]))->assertCreated();

        $this->assertDatabaseHas('venta_detalles', ['variante_id' => $servicio->id, 'costo_unitario' => 15]);
        $this->assertDatabaseHas('kardex', ['variante_id' => $this->variante->id, 'motivo' => 'venta']);
        $this->assertDatabaseMissing('kardex', ['variante_id' => $servicio->id]);
        $this->assertDatabaseMissing('inventario_stock', ['variante_id' => $servicio->id]);
    }

    public function test_la_compra_rechaza_servicios(): void
    {
        $this->prepararNegocio(['compras.crear']);
        $this->actingAs($this->usuario);
        $servicio = $this->varianteServicio();

        $this->postJson('/api/v1/compras', [
            'proveedor_id' => $this->proveedor->id,
            'items' => [['variante_id' => $servicio->id, 'cantidad' => 1, 'precio_compra' => 20]],
        ])->assertUnprocessable()->assertJsonPath('error_code', 'producto_es_servicio');

        $this->assertDatabaseMissing('inventario_stock', ['variante_id' => $servicio->id]);
    }

    public function test_devolver_una_venta_de_un_producto_que_ahora_es_servicio_no_reintegra(): void
    {
        $this->prepararNegocio(['ventas.crear', 'inventario.editar', 'devoluciones.crear']);
        $this->actingAs($this->usuario);
        $this->seleccionarTerminalDeCaja();
        $producto = Producto::factory()->create(['tenant_id' => $this->usuario->tenant_id]);
        $variante = ProductoVariante::factory()->for($producto)->create(['precio_venta' => 40]);
        InventarioStock::factory()->for($variante, 'variante')->for($this->sucursal)->create(['stock_actual' => 1]);

        $this->venderCambiarYDevolver($variante, $producto, 'servicio', 1);
    }

    public function test_devolver_un_servicio_vendido_antes_del_cambio_a_inventariable_no_reintegra(): void
    {
        $this->prepararNegocio(['ventas.crear', 'inventario.editar', 'devoluciones.crear']);
        $this->actingAs($this->usuario);
        $this->seleccionarTerminalDeCaja();
        $variante = $this->varianteServicio();

        $this->venderCambiarYDevolver($variante, $variante->producto()->firstOrFail(), 'inventariable', 0);
        $this->assertDatabaseMissing('inventario_stock', ['variante_id' => $variante->id]);
    }

    public function test_apartar_y_cancelar_un_servicio_no_toca_inventario(): void
    {
        $this->prepararNegocio(['apartados.crear', 'apartados.cancelar']);
        $this->actingAs($this->usuario);
        $servicio = $this->varianteServicio();
        $id = $this->postJson('/api/v1/apartados', [
            'cliente_id' => $this->cliente->ulid,
            'items' => [['variante_id' => $servicio->id, 'cantidad' => 1]],
        ])->assertCreated()->json('data.id');

        $datos = ['motivo' => 'El cliente cancela el servicio'];
        $token = self::conSupervisor($this->usuario, AccionSupervisor::CancelarApartado, $datos, $id);
        $this->patchJson('/api/v1/apartados/'.$id.'/cancelar', $datos, ['X-Autorizacion-Supervisor' => $token->token])->assertOk();
        $this->assertDatabaseMissing('inventario_stock', ['variante_id' => $servicio->id]);
        $this->assertDatabaseMissing('kardex', ['variante_id' => $servicio->id]);
    }

    public function test_el_conteo_rechaza_servicios(): void
    {
        $this->prepararNegocio(['inventario.contar']);
        $this->actingAs($this->usuario);
        $servicio = $this->varianteServicio();
        $id = $this->postJson('/api/v1/inventario/conteos', ['alcance' => 'total'])->assertCreated()->json('data.id');

        $this->putJson('/api/v1/inventario/conteos/'.$id.'/lineas', [
            'modo' => 'reemplazar',
            'lineas' => [['variante_id' => $servicio->id, 'contado' => 1]],
        ])->assertUnprocessable()->assertJsonPath('error_code', 'producto_es_servicio');

        $this->assertDatabaseMissing('inventario_stock', ['variante_id' => $servicio->id]);
    }

    public function test_el_traspaso_rechaza_servicios(): void
    {
        $this->prepararNegocio(['inventario.traspasar']);
        $this->actingAs($this->usuario);
        $servicio = $this->varianteServicio();
        $destino = Sucursal::factory()->create(['tenant_id' => $this->usuario->tenant_id]);

        $this->postJson('/api/v1/inventario/traspasos', [
            'sucursal_destino_id' => $destino->id,
            'lineas' => [['variante_id' => $servicio->id, 'cantidad' => 1]],
        ])->assertUnprocessable()->assertJsonPath('error_code', 'producto_es_servicio');

        $this->assertDatabaseMissing('inventario_stock', ['variante_id' => $servicio->id]);
    }

    public function test_anular_la_venta_de_un_servicio_no_reintegra(): void
    {
        $this->prepararNegocio(['ventas.crear', 'ventas.anular']);
        $this->actingAs($this->usuario);
        $this->seleccionarTerminalDeCaja();
        $servicio = $this->varianteServicio();
        $id = $this->postJson('/api/v1/ventas', $this->payloadVenta([
            'items' => [['variante_id' => $servicio->id, 'cantidad' => 1]],
            'pagos' => [['metodo_pago_id' => $this->metodoPago->id, 'monto' => 40]],
        ]))->assertCreated()->json('data.id');
        $datos = ['motivo' => 'El cliente cancela el servicio'];
        $token = self::conSupervisor($this->usuario, AccionSupervisor::AnularVenta, $datos, $id, sesionHash: hash('sha256', session()->getId()));

        $this->patchJson('/api/v1/ventas/'.$id.'/anular', $datos, ['X-Autorizacion-Supervisor' => $token->token])->assertOk();
        $this->assertDatabaseMissing('inventario_stock', ['variante_id' => $servicio->id]);
        $this->assertDatabaseMissing('kardex', ['variante_id' => $servicio->id]);
    }

    public function test_el_catalogo_muestra_el_servicio_sin_existencia_y_lo_excluye_del_filtro_de_stock(): void
    {
        $this->prepararNegocio(['inventario.ver']);
        $this->actingAs($this->usuario);
        $servicio = $this->varianteServicio();
        $producto = $servicio->producto()->firstOrFail();

        $this->getJson('/api/v1/productos?q='.rawurlencode($producto->nombre))->assertOk()
            ->assertJsonPath('data.0.tipo', 'servicio')->assertJsonMissingPath('data.0.stock_total');
        $this->getJson('/api/v1/productos/'.$producto->id)->assertOk()
            ->assertJsonMissingPath('data.variantes.0.stock_actual');
        $this->getJson('/api/v1/productos?filtro_agotados=1&q='.rawurlencode($producto->nombre))->assertOk()
            ->assertJsonCount(0, 'data');
    }

    public function test_el_codigo_del_servicio_resuelve_sin_existencia(): void
    {
        $this->prepararNegocio(['ventas.crear']);
        $this->actingAs($this->usuario);
        $servicio = $this->varianteServicio();
        $servicio->update(['codigo_barras' => '7500000000780']);

        $this->getJson('/api/v1/ventas/codigo?codigo=7500000000780')->assertOk()
            ->assertJsonPath('data.variante_id', $servicio->id)
            ->assertJsonMissingPath('data.stock_actual');
    }

    public function test_un_movimiento_manual_no_da_existencia_a_un_servicio(): void
    {
        $this->prepararNegocio(['inventario.editar']);
        $this->actingAs($this->usuario);
        $servicio = $this->varianteServicio();

        $this->postJson('/api/v1/inventario/movimientos', [
            'variante_id' => $servicio->id,
            'tipo' => 'entrada',
            'motivo' => 'ajuste',
            'cantidad' => 1,
        ])->assertUnprocessable()->assertJsonPath('error_code', 'producto_es_servicio');

        $this->assertDatabaseMissing('inventario_stock', ['variante_id' => $servicio->id]);
    }

    public function test_produccion_no_transforma_un_producto_en_un_servicio(): void
    {
        $this->prepararNegocio(['produccion.transformar']);
        $this->actingAs($this->usuario);
        $servicio = $this->varianteServicio();

        $this->postJson('/api/v1/transformaciones', [
            'variante_origen_id' => $this->variante->id,
            'variante_destino_id' => $servicio->id,
            'cantidad_origen' => 1,
            'cantidad_destino' => 1,
        ])->assertUnprocessable()->assertJsonPath('error_code', 'producto_es_servicio');

        $this->assertDatabaseMissing('inventario_stock', ['variante_id' => $servicio->id]);
    }

    public function test_un_servicio_no_acepta_presentaciones_ni_lotes(): void
    {
        $this->prepararNegocio(['inventario.crear', 'inventario.editar']);
        $this->actingAs($this->usuario);
        $servicio = $this->varianteServicio();

        $this->postJson('/api/v1/producto-variantes/'.$servicio->id.'/presentaciones', [
            'nombre' => 'Caja', 'factor' => 2, 'codigo_barras' => 'NO-ES-CAJA',
        ])->assertUnprocessable()->assertJsonPath('error_code', 'producto_es_servicio');

        $this->postJson('/api/v1/productos', [
            'nombre' => 'Servicio con lotes',
            'precio_compra' => 10,
            'tipo' => 'servicio',
            'maneja_lotes' => true,
        ])->assertUnprocessable()->assertJsonValidationErrors('maneja_lotes');
    }

    public function test_lotes_y_stock_bajo_omiten_un_servicio(): void
    {
        $this->prepararNegocio(['inventario.ver']);
        $this->actingAs($this->usuario);
        $servicio = $this->varianteServicio();
        InventarioStock::factory()->for($servicio, 'variante')->for($this->sucursal)->create([
            'stock_actual' => 0, 'stock_minimo' => 3,
        ]);
        InventarioLote::factory()->create([
            'tenant_id' => $this->usuario->tenant_id,
            'variante_id' => $servicio->id,
            'sucursal_id' => $this->sucursal->id,
        ]);

        $this->getJson('/api/v1/inventario/lotes?filtro_variante_id='.$servicio->id)->assertOk()->assertJsonCount(0, 'data');
        $this->assertSame(0, app(ExistenciasMetricas::class)->alertasStockBajo($this->contextoDeHoy()));
    }

    private function contextoDeHoy(): ContextoMetricas
    {
        $zona = new DateTimeZone('UTC');
        $hoy = now($zona)->toDateString();

        return new ContextoMetricas(
            $this->usuario->tenant_id, $this->sucursal->id, $zona,
            PeriodoMetricas::entre($hoy, $hoy, $zona), $hoy,
        );
    }

    public function test_convertir_una_cotizacion_vende_con_el_tipo_vigente(): void
    {
        $this->prepararNegocio(['cotizaciones.crear', 'cotizaciones.convertir', 'inventario.editar']);
        $this->actingAs($this->usuario);
        $this->seleccionarTerminalDeCaja();
        $producto = Producto::factory()->create(['tenant_id' => $this->usuario->tenant_id]);
        $variante = ProductoVariante::factory()->for($producto)->create(['precio_venta' => 40, 'costo' => 15]);
        $id = $this->postJson('/api/v1/cotizaciones', [
            'cliente_id' => $this->cliente->ulid,
            'items' => [['variante_id' => $variante->id, 'cantidad' => 1]],
        ])->assertCreated()->json('data.id');

        $this->putJson('/api/v1/productos/'.$producto->id, [
            'nombre' => $producto->nombre,
            'tipo' => 'servicio',
        ])->assertOk();
        $this->postJson('/api/v1/cotizaciones/'.$id.'/convertir', [
            'metodo_pago_id' => $this->metodoPago->id,
        ])->assertOk();

        $this->assertDatabaseHas('venta_detalles', ['variante_id' => $variante->id, 'costo_unitario' => 15]);
        $this->assertDatabaseMissing('inventario_stock', ['variante_id' => $variante->id]);
        $this->assertDatabaseMissing('kardex', ['variante_id' => $variante->id]);
    }

    public function test_liquidar_un_apartado_de_servicio_copia_el_precio_sin_reintegrar_ni_descontar_stock(): void
    {
        $this->prepararNegocio(['apartados.crear', 'apartados.abonar']);
        $this->actingAs($this->usuario);
        $this->seleccionarTerminalDeCaja();
        $servicio = $this->varianteServicio();
        $id = $this->postJson('/api/v1/apartados', [
            'cliente_id' => $this->cliente->ulid,
            'items' => [['variante_id' => $servicio->id, 'cantidad' => 1]],
        ])->assertCreated()->json('data.id');
        $this->postJson('/api/v1/apartados/'.$id.'/abonos', [
            'monto' => 40,
            'pagos' => [['metodo_pago_id' => $this->metodoPago->id, 'monto' => 40]],
        ])->assertOk();

        $this->patchJson('/api/v1/apartados/'.$id.'/liquidar')->assertOk()->assertJsonPath('data.estado', 'completado');
        $this->assertDatabaseHas('venta_detalles', ['variante_id' => $servicio->id, 'precio_unitario' => 40, 'costo_unitario' => 15]);
        $this->assertDatabaseMissing('inventario_stock', ['variante_id' => $servicio->id]);
        $this->assertDatabaseMissing('kardex', ['variante_id' => $servicio->id]);
    }

    private function venderCambiarYDevolver(ProductoVariante $variante, Producto $producto, string $tipo, int $movimientos): void
    {
        $venta = $this->postJson('/api/v1/ventas', $this->payloadVenta([
            'items' => [['variante_id' => $variante->id, 'cantidad' => 1]],
            'pagos' => [['metodo_pago_id' => $this->metodoPago->id, 'monto' => 40]],
        ]))->assertCreated()->json('data.id');

        $this->putJson('/api/v1/productos/'.$producto->id, [
            'nombre' => $producto->nombre,
            'tipo' => $tipo,
        ])->assertOk()->assertJsonPath('data.tipo', $tipo);

        $this->postJson('/api/v1/devoluciones', [
            'venta_id' => $venta,
            'tipo' => 'devolucion',
            'tipo_reembolso' => 'nota_credito',
            'items_devueltos' => [['variante_id' => $variante->id, 'cantidad' => 1]],
        ])->assertCreated();

        $this->assertSame($movimientos, Kardex::query()->where('variante_id', $variante->id)->count());
    }

    private function varianteServicio(): ProductoVariante
    {
        $producto = Producto::factory()->create(['tenant_id' => $this->usuario->tenant_id, 'tipo' => 'servicio']);

        return ProductoVariante::factory()->create(['producto_id' => $producto->id, 'precio_venta' => 40, 'costo' => 15]);
    }

    private function productoApartado(string $tipo, Apartado $apartado): Producto
    {
        $producto = Producto::factory()->create(['tenant_id' => $this->usuario->tenant_id, 'tipo' => $tipo]);
        $variante = ProductoVariante::factory()->create(['producto_id' => $producto->id]);
        $detalle = ApartadoDetalle::factory()->create(['apartado_id' => $apartado->id, 'variante_id' => $variante->id]);

        $this->assertDatabaseHas('apartados', ['id' => $apartado->id, 'tenant_id' => $producto->tenant_id, 'estado' => $apartado->estado]);
        $this->assertDatabaseHas('apartado_detalles', ['id' => $detalle->id, 'apartado_id' => $apartado->id, 'variante_id' => $variante->id]);
        $this->assertDatabaseHas('producto_variantes', ['id' => $variante->id, 'producto_id' => $producto->id]);

        return $producto;
    }
}
