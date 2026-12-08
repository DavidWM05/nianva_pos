<?php

declare(strict_types=1);

namespace App\Modules\Apartados\Services;

use App\Modules\Apartados\Exceptions\AbonoPagoNoCuadraException;
use App\Modules\Apartados\Exceptions\ApartadoEstadoInvalidoException;
use App\Modules\Apartados\Exceptions\ApartadoSaldoInsuficienteException;
use App\Modules\Apartados\Models\Apartado;
use App\Modules\Apartados\Models\ApartadoAbono;
use App\Modules\Apartados\Models\ApartadoAbonoPago;
use App\Modules\Apartados\Models\ApartadoDetalle;
use App\Modules\Apartados\Models\ApartadoLineaRegla;
use App\Modules\Apartados\Support\ResultadoCancelacion;
use App\Modules\Crm\Models\Cliente;
use App\Modules\Inventario\Dtos\LotesBloqueados;
use App\Modules\Inventario\Models\InventarioStock;
use App\Modules\Inventario\Models\ProductoVariante;
use App\Modules\Inventario\Services\InventarioService;
use App\Modules\Inventario\Support\UnidadDeVariante;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Support\Cantidad;
use App\Modules\Nucleo\Support\Dinero;
use App\Modules\Precios\Services\PricingService;
use App\Modules\Precios\Support\Carrito;
use App\Modules\Precios\Support\ContextoPrecio;
use App\Modules\Precios\Support\FotoDePrecio;
use App\Modules\Precios\Support\LineaCarrito;
use App\Modules\Tpv\Models\CajaSesion;
use App\Modules\Tpv\Services\VentaService;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

/**
 * Unico punto de entrada para crear, abonar, liquidar y cancelar apartados
 * (layaway). Decision de diseno documentada aqui porque el documento de
 * arquitectura no la resuelve explicitamente:
 *
 * Un apartado RESERVA stock descontando inventario_stock de inmediato --
 * exactamente como una venta -- en vez de usar un campo separado de "stock
 * reservado". Motivos:
 *
 *   1. El propio documento ya reserva 'apartado' como motivo valido en el
 *      ENUM de kardex (motivo VARCHAR/ENUM incluye 'apartado' junto a
 *      'venta','compra','devolucion','merma','ajuste'), senal fuerte de que
 *      la intencion original ya era tratarlo como un movimiento real de
 *      kardex, no como un contador aparte.
 *   2. InventarioService::registrarMovimientoConStock() es el UNICO punto de
 *      escritura de inventario_stock en todo el sistema (invariante ya
 *      establecida por Inventario y reforzada por Tpv). Un campo de "stock
 *      reservado" separado crearia una segunda fuente de verdad sobre
 *      "cuanto puedo vender de esta variante" que Ventas y Compras tendrian
 *      que aprender a consultar tambien -- justo el tipo de acoplamiento
 *      implicito que este proyecto evita en todos los demas modulos.
 *   3. Es la semantica mas simple para el vendedor en piso: si esta
 *      apartado, no esta disponible para venderse a alguien mas, punto.
 *
 * La contraparte (liquidar/cancelar deben LIBERAR esa reserva) se resuelve
 * con un movimiento compensatorio 'entrada'/'ajuste' antes de re-descontar
 * (liquidar, via VentaService) o de dejarlo disponible (cancelar) -- ver
 * liquidar() y cancelar() abajo. Todo dentro de la misma transaccion que
 * hace el resto del metodo, asi que no hay ventana donde otro proceso
 * concurrente pueda tomar ese stock entre la liberacion y su siguiente uso.
 */
class ApartadoService
{
    public function __construct(
        private readonly PricingService $pricingService,
        private readonly InventarioService $inventarioService,
        private readonly VentaService $ventaService,
    ) {}

    /**
     * @param  array{tenant_id:int, sucursal_id:int, lista_precio_id?:?int, cliente_id:int, usuario_id:int, fecha_vencimiento?:?string, notas?:?string}  $datosApartado
     * @param  list<array{variante_id:int, cantidad:int|float}>  $items
     * @param  array<int, InventarioStock>  $stocks
     * @param  array<int, string>  $costosServicios
     */
    public function crearApartadoConStocks(array $datosApartado, array $items, array $stocks, ?string $folio = null, ?LotesBloqueados $lotes = null, array $costosServicios = []): Apartado
    {
        $this->exigirTransaccion();
        if ($items === []) {
            throw new InvalidArgumentException('Un apartado necesita al menos una linea.');
        }

        $tenantId = $datosApartado['tenant_id'];
        $sucursalId = $datosApartado['sucursal_id'];

        $this->verificarPertenencia($tenantId, $sucursalId, $datosApartado['cliente_id']);

        [$lineas, $total] = $this->resolverLineas($tenantId, $items, new ContextoPrecio($tenantId, $sucursalId, $datosApartado['cliente_id'], CarbonImmutable::now(), $datosApartado['lista_precio_id'] ?? null));

        $apartado = Apartado::query()->create([
            'folio' => $folio,
            'lista_precio_id' => $datosApartado['lista_precio_id'] ?? null,
            'tenant_id' => $tenantId,
            'sucursal_id' => $sucursalId,
            'cliente_id' => $datosApartado['cliente_id'],
            'usuario_id' => $datosApartado['usuario_id'],
            'total' => $total,
            'estado' => 'activo',
            'fecha_vencimiento' => $datosApartado['fecha_vencimiento'] ?? null,
            'notas' => $datosApartado['notas'] ?? null,
        ]);

        foreach ($lineas as $linea) {
            // DAT-03: foto completa; el costo es el promedio vigente al apartar (stock bloqueado).
            $detalle = ApartadoDetalle::create([
                'apartado_id' => $apartado->id,
                'variante_id' => $linea['variante_id'],
                'cantidad' => $linea['cantidad'],
                'precio_unitario' => $linea['precio_unitario'],
                'descuento' => $linea['descuento'],
                'lista_precio_id' => $linea['lista_precio_id'],
                'lista_precio_nombre' => $linea['lista_precio_nombre'],
                'mayoreo_desde' => $linea['mayoreo_desde'],
                'regla_precio_id' => $linea['regla_precio_id'],
                'regla_nombre' => $linea['regla_nombre'],
                'costo_unitario' => $costosServicios[$linea['variante_id']] ?? $stocks[$linea['variante_id']]->getAttribute('costo_promedio'),
                'tasa_impuesto' => $linea['tasa_impuesto'],
                'exento' => $linea['exento'],
                'impuesto' => $linea['impuesto'],
                'unidad_medida_id' => $linea['unidad_medida_id'],
                'factor' => $linea['factor'],
                'subtotal' => $linea['subtotal'],
            ]);
            foreach ($linea['reglas'] as $regla) {
                ApartadoLineaRegla::create(['apartado_detalle_id' => $detalle->id, ...$regla]);
            }

            if (isset($costosServicios[$linea['variante_id']])) {
                continue;
            }

            // Reserva: descuenta inventario_stock igual que una venta (ver docblock de clase).
            $this->inventarioService->registrarSalidaConStock(
                stock: $stocks[$linea['variante_id']],
                cantidad: $linea['cantidad'],
                motivo: 'apartado',
                usuarioId: $datosApartado['usuario_id'],
                referenciaTabla: 'apartados',
                referenciaId: $apartado->id,
                lotes: $lotes,
            );
        }

        return $apartado->load('detalles');
    }

    /**
     * @param  list<array{metodo_pago_id:int, monto:float}>  $pagos
     *
     * @throws AbonoPagoNoCuadraException si la suma de pagos no coincide con el monto del abono.
     */
    public function registrarAbonoConApartado(Apartado $apartado, float $monto, int $usuarioId, array $pagos, ?string $notas = null): ApartadoAbono
    {
        $this->exigirTransaccion();
        if ($apartado->estado !== 'activo') {
            throw new ApartadoEstadoInvalidoException($apartado->id, $apartado->estado, 'abonar');
        }

        if ($pagos === []) {
            throw new InvalidArgumentException('Un abono necesita al menos un metodo de pago.');
        }

        $monto = round($monto, 2);
        $montoCentavos = (int) round($monto * 100);
        $sumaCentavos = (int) round(array_sum(array_column($pagos, 'monto')) * 100);

        if ($sumaCentavos !== $montoCentavos) {
            throw new AbonoPagoNoCuadraException($monto, $sumaCentavos / 100);
        }

        $abonado = Dinero::desde((string) $apartado->getAttribute('total_abonado'));
        $importe = Dinero::desde(sprintf('%.2F', $monto));
        $saldoAnterior = Dinero::desde((string) $apartado->getAttribute('total'))->restar($abonado);
        $abono = ApartadoAbono::query()->create([
            'apartado_id' => $apartado->id,
            'monto' => $importe->aCadena(),
            'saldo_anterior' => $saldoAnterior->aCadena(),
            'saldo_nuevo' => $saldoAnterior->restar($importe)->aCadena(),
            'usuario_id' => $usuarioId,
            'notas' => $notas,
        ]);

        foreach ($pagos as $pago) {
            ApartadoAbonoPago::create([
                'abono_id' => $abono->id,
                'metodo_pago_id' => $pago['metodo_pago_id'],
                'monto' => $pago['monto'],
            ]);
        }

        $apartado->update([
            'total_abonado' => round((float) $apartado->total_abonado + $monto, 2),
        ]);

        return $abono->load('pagos');
    }

    /**
     * Libera la reserva de stock de cada linea (entrada/ajuste) y delega la
     * venta real a VentaService::registrarVentaConBloqueos(), que la vuelve a
     * descontar (salida/venta) -- neto cero en stock, pero con un rastro de
     * kardex legible: reservado por el apartado -> liberado al liquidar ->
     * consumido por la venta.
     *
     * Los items se re-cotizan via PricingService dentro de
     * VentaService::registrarVentaConBloqueos() (misma autoridad de precios que
     * cualquier otra venta) -- si una regla de precio cambio entre la
     * creacion del apartado y su liquidacion, el total de la venta
     * resultante puede diferir del total original del apartado. No se
     * implementa proteccion de precio ("price lock"): el documento no la
     * pide y no es un requisito trivial -- se deja como limitacion conocida.
     *
     * abono_previo = total_abonado le indica a VentaService cuanto ya se
     * cobro antes (via abonos), asi que exige pagos nuevos solo por el
     * residual (normalmente 0 si el apartado ya esta completamente pagado).
     *
     * @param  array<int, InventarioStock>  $stocks
     * @param  array<int, list<array{lote_id: ?int, cantidad: int|float}>>  $salidas
     * @param  array<int, string>  $costosServicios
     *
     * @throws ApartadoSaldoInsuficienteException si total_abonado < total.
     */
    public function liquidarConBloqueos(Apartado $apartado, int $usuarioId, ?CajaSesion $caja, array $stocks, ?string $folioVenta = null, ?LotesBloqueados $lotes = null, array $salidas = [], array $costosServicios = []): Apartado
    {
        $this->exigirTransaccion();
        if ($apartado->estado !== 'activo') {
            throw new ApartadoEstadoInvalidoException($apartado->id, $apartado->estado, 'liquidar');
        }

        if ((float) $apartado->total_abonado < (float) $apartado->total) {
            throw new ApartadoSaldoInsuficienteException($apartado->id, (float) $apartado->total, (float) $apartado->total_abonado);
        }

        $detalles = $apartado->detalles()->with('reglas')->get();

        foreach ($detalles as $detalle) {
            if (isset($costosServicios[$detalle->getAttribute('variante_id')])) {
                continue;
            }

            $this->inventarioService->reintegrarSalidaConStock(
                $stocks[$detalle->variante_id], $detalle->cantidad, $usuarioId,
                'apartados', $apartado->id, $lotes, $salidas, preferirReservado: true,
            );
        }

        $items = array_values($detalles->map(fn ($detalle) => [
            'variante_id' => (int) $detalle->getAttribute('variante_id'),
            'cantidad' => Cantidad::numero($detalle->getAttribute('cantidad')),
        ])->all());

        // DAT-03: la venta cobra lo acordado al apartar. Copia la foto de cada linea (precio,
        // descuento, reglas, lista e impuesto); el costo lo toma la venta del stock al liquidar.
        $fotos = array_values($detalles->map(fn (Model $detalle): array => [
            'variante_id' => (int) $detalle->getAttribute('variante_id'),
            'cantidad' => Cantidad::numero($detalle->getAttribute('cantidad')),
            'precio_unitario' => (string) $detalle->getAttribute('precio_unitario'),
            'descuento_aplicado' => (string) $detalle->getAttribute('descuento'),
            'lista_precio_id' => $detalle->getAttribute('lista_precio_id'),
            'lista_precio_nombre' => $detalle->getAttribute('lista_precio_nombre'),
            'mayoreo_desde' => $detalle->getAttribute('mayoreo_desde'),
            'regla_precio_id' => $detalle->getAttribute('regla_precio_id'),
            'regla_nombre' => $detalle->getAttribute('regla_nombre'),
            'reglas' => array_values($detalle->getRelationValue('reglas')->map(fn (Model $regla): array => [
                'regla_precio_id' => (int) $regla->getAttribute('regla_precio_id'),
                'regla_nombre' => (string) $regla->getAttribute('regla_nombre'),
                'descuento' => (string) $regla->getAttribute('descuento'),
            ])->all()),
            'tasa_impuesto' => (string) $detalle->getAttribute('tasa_impuesto'),
            'exento' => (bool) $detalle->getAttribute('exento'),
            'impuesto' => (string) $detalle->getAttribute('impuesto'),
            'unidad_medida_id' => (int) $detalle->getAttribute('unidad_medida_id'),
            'factor' => (string) $detalle->getAttribute('factor'),
            'subtotal' => (string) $detalle->getAttribute('subtotal'),
        ])->all());

        $venta = $this->ventaService->registrarVentaConBloqueos(
            datosVenta: [
                'tenant_id' => $apartado->tenant_id,
                'sucursal_id' => $apartado->sucursal_id,
                'usuario_id' => $usuarioId,
                'cliente_id' => $apartado->cliente_id,
                'lista_precio_id' => $apartado->getAttribute('lista_precio_id'),
                'abono_previo' => (float) $apartado->total_abonado,
            ],
            items: $items,
            pagos: [],
            cajaSesion: $caja,
            stocks: $stocks,
            folio: $folioVenta,
            fotosCopiadas: $fotos,
            lotes: $lotes,
            costosServicios: $costosServicios,
        );

        $apartado->update([
            'venta_id' => $venta->id,
            'estado' => 'completado',
            'fecha_completado' => now(),
        ]);

        return $apartado->refresh()->load('venta');
    }

    /**
     * Libera la reserva de stock de cada linea (entrada/ajuste) y marca el
     * apartado como cancelado. Los abonos ya cobrados NO se revierten aqui
     * -- como se pide, eso es una decision de negocio (reembolso en
     * efectivo, nota de credito, etc.) fuera del alcance de este modulo. El
     * resultado solo senala cuanto quedo pendiente de resolver.
     *
     * @param  array<int, InventarioStock>  $stocks
     * @param  array<int, list<array{lote_id: ?int, cantidad: int|float}>>  $salidas
     * @param  array<int, int>|null  $variantesReintegrables
     */
    public function cancelarConStocks(Apartado $apartado, string $motivo, Usuario $usuario, array $stocks, ?LotesBloqueados $lotes = null, array $salidas = [], ?array $variantesReintegrables = null): ResultadoCancelacion
    {
        $this->exigirTransaccion();
        if ($apartado->estado !== 'activo') {
            throw new ApartadoEstadoInvalidoException($apartado->id, $apartado->estado, 'cancelar');
        }

        foreach ($apartado->detalles as $detalle) {
            if ($variantesReintegrables !== null && ! in_array($detalle->getAttribute('variante_id'), $variantesReintegrables, true)) {
                continue;
            }

            $this->inventarioService->reintegrarSalidaConStock(
                $stocks[$detalle->variante_id], $detalle->cantidad, $usuario->id,
                'apartados', $apartado->id, $lotes, $salidas,
            );
        }

        $apartado->update([
            'estado' => 'cancelado',
            'fecha_cancelado' => now(),
            'usuario_cancelacion_id' => $usuario->id,
            'motivo_cancelacion' => $motivo,
        ]);

        $montoAbonadoPendiente = (float) $apartado->total_abonado;

        return new ResultadoCancelacion(
            apartado: $apartado->refresh(),
            tieneAbonosPendientes: $montoAbonadoPendiente > 0.0,
            montoAbonadoPendiente: $montoAbonadoPendiente,
        );
    }

    private function exigirTransaccion(): void
    {
        if (DB::connection()->transactionLevel() === 0) {
            throw new \LogicException('ApartadoService requiere una transacción abierta por una Action.');
        }
    }

    /**
     * @param  list<array{variante_id:int, cantidad:int|float}>  $items
     * @return array{0: list<array<string, mixed>>, 1: float}
     */
    private function resolverLineas(int $tenantId, array $items, ContextoPrecio $contexto): array
    {
        $unidades = [];
        foreach ($items as $indice => $item) {
            if ($item['cantidad'] <= 0) {
                throw new InvalidArgumentException('La cantidad de cada linea debe ser mayor a cero.');
            }

            $variante = ProductoVariante::sinTenant()->with('producto')->findOrFail($item['variante_id']);

            if ($variante->producto->tenant_id !== $tenantId) {
                throw new InvalidArgumentException("La variante {$item['variante_id']} no pertenece al tenant {$tenantId}.");
            }

            if (! $variante instanceof ProductoVariante) {
                throw new InvalidArgumentException("La variante {$item['variante_id']} no existe.");
            }
            $unidades[$indice] = UnidadDeVariante::idPara($variante);
        }
        $cotizacion = $this->pricingService->cotizar(new Carrito(array_map(static fn (array $item): LineaCarrito => new LineaCarrito((int) $item['variante_id'], $item['cantidad']), $items)), $contexto);
        $lineas = [];
        foreach ($cotizacion->lineas as $indice => $linea) {
            $lineas[] = [
                ...FotoDePrecio::de($linea),
                'variante_id' => $linea->varianteId, 'cantidad' => $linea->cantidad,
                'unidad_medida_id' => $unidades[$indice], 'subtotal' => $linea->total,
            ];
        }

        return [$lineas, $cotizacion->subtotal];
    }

    /**
     * Comparacion explicita contra el tenant_id recibido, no contra
     * TenantContext ambiental -- mismo criterio que
     * VentaService::verificarPertenencia().
     */
    private function verificarPertenencia(int $tenantId, int $sucursalId, int $clienteId): void
    {
        $sucursal = Sucursal::sinTenant()->findOrFail($sucursalId);

        if ($sucursal->tenant_id !== $tenantId) {
            throw new InvalidArgumentException("La sucursal {$sucursalId} no pertenece al tenant {$tenantId}.");
        }

        $cliente = Cliente::sinTenant()->findOrFail($clienteId);

        if ($cliente->tenant_id !== $tenantId) {
            throw new InvalidArgumentException("El cliente {$clienteId} no pertenece al tenant {$tenantId}.");
        }
    }
}
