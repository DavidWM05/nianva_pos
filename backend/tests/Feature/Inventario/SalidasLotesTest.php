<?php

declare(strict_types=1);

namespace Tests\Feature\Inventario;

use App\Aplicacion\Apartados\CancelarApartado;
use App\Aplicacion\Apartados\CrearApartado;
use App\Aplicacion\Apartados\LiquidarApartado;
use App\Aplicacion\Cotizaciones\ConvertirCotizacion;
use App\Aplicacion\Devoluciones\RegistrarDevolucion;
use App\Aplicacion\Inventario\RegistrarCompra;
use App\Aplicacion\Produccion\CompletarOrden;
use App\Aplicacion\Produccion\RegistrarTransformacion;
use App\Aplicacion\Ventas\AnularVenta;
use App\Aplicacion\Ventas\RegistrarVenta;
use App\Modules\Apartados\Dtos\CancelarApartadoDto;
use App\Modules\Apartados\Dtos\CrearApartadoDto;
use App\Modules\Apartados\Dtos\LineaApartadoDto;
use App\Modules\Apartados\Dtos\LiquidarApartadoDto;
use App\Modules\Apartados\Models\Apartado;
use App\Modules\Cotizaciones\Dtos\ConvertirCotizacionDto;
use App\Modules\Devoluciones\Dtos\CrearDevolucionDto;
use App\Modules\Devoluciones\Dtos\ItemDevueltoDto;
use App\Modules\Devoluciones\Dtos\PagoDevolucionDto;
use App\Modules\Inventario\Dtos\CompraDto;
use App\Modules\Inventario\Dtos\DatosLote;
use App\Modules\Inventario\Dtos\LineaCompraDto;
use App\Modules\Inventario\Exceptions\StockInsuficienteException;
use App\Modules\Inventario\Models\InventarioLote;
use App\Modules\Inventario\Models\Kardex;
use App\Modules\Inventario\Models\ProductoVariante;
use App\Modules\Nucleo\Exceptions\ExcepcionNegocio;
use App\Modules\Nucleo\Support\AccionSupervisor;
use App\Modules\Produccion\Dtos\CrearTransformacionDto;
use App\Modules\Tpv\Dtos\AnularVentaDto;
use App\Modules\Tpv\Dtos\CrearVentaDto;
use App\Modules\Tpv\Dtos\LineaVentaDto;
use App\Modules\Tpv\Dtos\PagoDto;
use App\Modules\Tpv\Models\Venta;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\Support\AutorizaOperaciones;
use Tests\Support\PreparaArq04e;
use Tests\TestCase;

final class SalidasLotesTest extends TestCase
{
    use AutorizaOperaciones, PreparaArq04e, RefreshDatabase;

    private function preparar(): array
    {
        $this->travelTo(now()->setDate(2026, 12, 6)->setTime(12, 0));
        $datos = $this->negocio04b(stockInicial: 0);
        $datos['producto']->update(['maneja_lotes' => true]);

        return $datos;
    }

    private function ingresar(array $datos, string $codigo, string $fecha, int $cantidad): InventarioLote
    {
        app(RegistrarCompra::class)->ejecutar(new CompraDto(
            $datos['proveedor']->id,
            null,
            [new LineaCompraDto($datos['variante']->id, $cantidad, 10, new DatosLote($codigo, $fecha, 'dia'))],
        ), $datos['usuario']);

        return InventarioLote::query()->where('codigo', $codigo)->sole();
    }

    private function vender(array $datos, int $cantidad): Venta
    {
        return app(RegistrarVenta::class)->ejecutar(new CrearVentaDto(
            clienteId: $datos['cliente']->id,
            items: [new LineaVentaDto($datos['variante']->id, $cantidad)],
            pagos: [new PagoDto($datos['metodo']->id, $cantidad * 100)],
            cuponCodigo: null,
            descuentoManual: 0,
            giftCardCodigo: null,
            notaCreditoId: null,
        ), $datos['usuario'], terminal: $datos['terminal']);
    }

    private function saldo(InventarioLote $lote, int $cantidad): void
    {
        $this->assertSame($cantidad, $lote->refresh()->getAttribute('cantidad'));
    }

    public function test_venta_consume_dos_lotes_fefo_y_salta_el_caducado(): void
    {
        $datos = $this->preparar();
        $vencido = $this->ingresar($datos, 'VENCIDO', '2026-12-05', 3);
        $tarde = $this->ingresar($datos, 'TARDE', '2026-12-19', 4);
        $primero = $this->ingresar($datos, 'PRIMERO', '2026-12-07', 2);

        $venta = $this->vender($datos, 3);
        $this->saldo($vencido, 3);
        $this->saldo($primero, 0);
        $this->saldo($tarde, 3);
        $this->assertSame(6, $datos['stock']->refresh()->stock_actual);
        $movimientos = Kardex::query()->where('referencia_tabla', 'ventas')->where('referencia_id', $venta->id)
            ->where('tipo', 'salida')->orderBy('id')->get();
        $this->assertSame([$primero->id, $tarde->id], $movimientos->pluck('lote_id')->all());
        $this->assertSame([9, 7], $movimientos->pluck('stock_antes')->all());
        $this->assertSame([7, 6], $movimientos->pluck('stock_despues')->all());
    }

    public function test_existencia_caducada_no_surte_y_se_conserva_el_saldo(): void
    {
        $datos = $this->preparar();
        $lote = $this->ingresar($datos, 'VENCIDO', '2026-12-05', 2);
        try {
            $this->vender($datos, 1);
            self::fail('Se vendió un lote caducado.');
        } catch (ExcepcionNegocio $error) {
            $this->assertSame('stock_caducado', $error->errorCode());
        }

        $this->saldo($lote, 2);
        $this->assertSame(2, $datos['stock']->refresh()->stock_actual);
        $this->assertDatabaseCount('ventas', 0);
    }

    public function test_si_ni_el_stock_caducado_alcanza_conserva_stock_insuficiente(): void
    {
        $datos = $this->preparar();
        $this->ingresar($datos, 'VENCIDO', '2026-12-05', 1);
        $this->expectException(StockInsuficienteException::class);
        $this->vender($datos, 2);
    }

    public function test_anular_revierte_los_dos_lotes_originales_y_el_kardex(): void
    {
        $datos = $this->preparar();
        $primero = $this->ingresar($datos, 'PRIMERO', '2026-12-07', 2);
        $tarde = $this->ingresar($datos, 'TARDE', '2026-12-19', 3);
        $venta = $this->vender($datos, 3);
        $this->saldo($primero, 0);
        app(AnularVenta::class)->ejecutar(
            new AnularVentaDto('Anulación B3b'), $venta, $datos['usuario'],
            self::conSupervisor($datos['usuario'], AccionSupervisor::AnularVenta, [], $venta->ulid),
        );
        $this->saldo($primero, 2);
        $this->saldo($tarde, 3);
        $this->assertSame(5, $datos['stock']->refresh()->stock_actual);
        $this->assertSame([$primero->id, $tarde->id], $this->lotesDe('ventas', $venta->id, 'entrada'));
    }

    public function test_devolucion_parcial_regresa_al_lote_de_fecha_mas_lejana_y_merma_no_regresa(): void
    {
        $datos = $this->preparar();
        $primero = $this->ingresar($datos, 'PRIMERO', '2026-12-07', 2);
        $tarde = $this->ingresar($datos, 'TARDE', '2026-12-19', 4);
        $venta = $this->vender($datos, 4);

        foreach ([false, true] as $merma) {
            $resultado = app(RegistrarDevolucion::class)->ejecutar(new CrearDevolucionDto(
                $venta->id, 'devolucion', [new ItemDevueltoDto($datos['variante']->id, 1, $merma)],
                [], [new PagoDevolucionDto($datos['metodo']->id, 100)], null, 'efectivo',
            ), $datos['usuario'], self::conSupervisor($datos['usuario'], AccionSupervisor::Reembolsar, [], $venta->ulid), $datos['terminal']);
            $this->assertSame($merma ? [] : [$tarde->id], $this->lotesDe('devoluciones', $resultado['devolucion']->id, 'entrada'));
        }

        $this->saldo($primero, 0);
        $this->saldo($tarde, 3);
        $this->assertSame(3, $datos['stock']->refresh()->stock_actual);
    }

    public function test_cancelar_apartado_devuelve_la_reserva_incluso_si_ya_caduco(): void
    {
        $datos = $this->preparar();
        $lote = $this->ingresar($datos, 'PRIMERO', '2026-12-07', 2);
        $apartado = $this->apartar($datos, 2);
        $this->saldo($lote, 0);
        $this->travel(2)->days();

        app(CancelarApartado::class)->ejecutar(
            new CancelarApartadoDto('Cancelación B3b'), $apartado, $datos['usuario'],
            self::conSupervisor($datos['usuario'], AccionSupervisor::CancelarApartado, [], $apartado->ulid),
        );
        $this->saldo($lote, 2);
        $this->assertSame(2, $datos['stock']->refresh()->stock_actual);
        $this->assertSame([$lote->id], $this->lotesDe('apartados', $apartado->id, 'entrada'));
    }

    public function test_liquidacion_respeta_lote_reservado_aunque_entro_otro_que_caduca_antes(): void
    {
        $datos = $this->preparar();
        $reservado = $this->ingresar($datos, 'RESERVADO', '2026-12-19', 2);
        $apartado = $this->apartar($datos, 2);
        $urgente = $this->ingresar($datos, 'URGENTE', '2026-12-07', 4);

        $venta = $this->liquidar($datos, $apartado)->venta;
        $this->assertSame([$reservado->id], $this->lotesDe('ventas', $venta->id, 'salida'));
        $this->saldo($reservado, 0);
        $this->saldo($urgente, 4);
        $this->assertSame(4, $datos['stock']->refresh()->stock_actual);
    }

    public function test_liquidacion_sustituye_lote_reservado_caducado_por_fefo(): void
    {
        $datos = $this->preparar();
        $reservado = $this->ingresar($datos, 'RESERVADO', '2026-12-07', 2);
        $apartado = $this->apartar($datos, 2);
        $vigente = $this->ingresar($datos, 'VIGENTE', '2026-12-19', 4);
        $this->travel(2)->days();

        $venta = $this->liquidar($datos, $apartado)->venta;
        $this->assertSame([$vigente->id], $this->lotesDe('ventas', $venta->id, 'salida'));
        $this->saldo($reservado, 2);
        $this->saldo($vigente, 2);
        $this->assertSame(4, $datos['stock']->refresh()->stock_actual);
    }

    public function test_liquidacion_sin_reemplazo_vigente_revierte_y_deja_activo_el_apartado(): void
    {
        $datos = $this->preparar();
        $reservado = $this->ingresar($datos, 'RESERVADO', '2026-12-07', 2);
        $apartado = $this->apartar($datos, 2);
        $this->travel(2)->days();

        try {
            DB::transaction(fn () => $this->liquidar($datos, $apartado));
            self::fail('Se liquidó un apartado caducado.');
        } catch (ExcepcionNegocio $error) {
            $this->assertSame('stock_caducado', $error->errorCode());
        }
        $this->saldo($reservado, 0);
        $this->assertSame(0, $datos['stock']->refresh()->stock_actual);
        $this->assertSame('activo', $apartado->refresh()->estado);
        $this->assertNull($apartado->venta_id);
        $this->assertSame([], $this->lotesDe('apartados', $apartado->id, 'entrada'));
    }

    private function apartar(array $datos, int $cantidad): Apartado
    {
        return app(CrearApartado::class)->ejecutar(new CrearApartadoDto(
            $datos['cliente']->id, [new LineaApartadoDto($datos['variante']->id, $cantidad)], null, null,
        ), $datos['usuario']);
    }

    private function liquidar(array $datos, Apartado $apartado): Apartado
    {
        $apartado->update(['total_abonado' => $apartado->total]);

        return app(LiquidarApartado::class)->ejecutar(new LiquidarApartadoDto, $apartado, $datos['usuario'], $datos['terminal']);
    }

    private function lotesDe(string $tabla, int $id, string $tipo): array
    {
        return Kardex::query()->where('referencia_tabla', $tabla)->where('referencia_id', $id)
            ->where('tipo', $tipo)->orderBy('id')->pluck('lote_id')->all();
    }

    public function test_transformacion_aplica_fefo_y_registra_destino_sin_lote(): void
    {
        $datos = $this->preparar();
        $vencido = $this->ingresar($datos, 'VENCIDO', '2026-12-04', 3);
        $vigente = $this->ingresar($datos, 'VIGENTE', '2026-12-19', 4);
        $destino = ProductoVariante::factory()->for($datos['producto'])->create();
        app(RegistrarTransformacion::class)->ejecutar(
            new CrearTransformacionDto($datos['variante']->id, $destino->id, 2, 1, null),
            $datos['usuario'],
        );
        $this->saldo($vencido, 3);
        $this->saldo($vigente, 2);
        $this->assertSame(5, $datos['stock']->refresh()->stock_actual);
        $this->assertDatabaseHas('inventario_lotes', ['variante_id' => $destino->id, 'codigo' => null, 'cantidad' => 1]);
        $this->assertDatabaseHas('inventario_stock', ['variante_id' => $destino->id, 'stock_actual' => 1]);
    }

    public function test_orden_completada_ingresa_el_producto_terminado_en_sin_lote(): void
    {
        $datos = $this->negocio04e();
        $datos['producto']->update(['maneja_lotes' => true]);
        app(CompletarOrden::class)->ejecutar($datos['orden']->id, 1);
        $this->assertDatabaseHas('inventario_lotes', ['variante_id' => $datos['destino']->id, 'codigo' => null, 'cantidad' => 1]);
        $this->assertSame(1, $datos['stockDestino']->refresh()->stock_actual);
    }

    public function test_convertir_cotizacion_consume_el_lote_vigente_en_la_venta(): void
    {
        $datos = $this->negocio04e();
        $this->travelTo(now()->setDate(2026, 12, 6)->setTime(12, 0));
        $datos['stock']->update(['stock_actual' => 0]);
        $datos['producto']->update(['maneja_lotes' => true]);
        $vencido = $this->ingresar($datos, 'VENCIDO', '2026-12-05', 1);
        $vigente = $this->ingresar($datos, 'VIGENTE', '2026-12-18', 1);
        $venta = app(ConvertirCotizacion::class)->ejecutar(
            new ConvertirCotizacionDto($datos['metodo']->id),
            $datos['cotizacion']->id, $datos['usuario'], $datos['terminal'],
        );
        $this->saldo($vencido, 1);
        $this->saldo($vigente, 0);
        $this->assertSame(1, $datos['stock']->refresh()->stock_actual);
        $this->assertSame([$vigente->id], $this->lotesDe('ventas', $venta->id, 'salida'));
    }
}
