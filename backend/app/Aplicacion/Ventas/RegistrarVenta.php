<?php

declare(strict_types=1);

namespace App\Aplicacion\Ventas;

use App\Aplicacion\Caja\CajaDeTerminal;
use App\Aplicacion\Clientes\ExigirClienteActivo;
use App\Aplicacion\Folios\Folios;
use App\Aplicacion\Inventario\BloqueosLotes;
use App\Aplicacion\Inventario\RegistrarMovimiento;
use App\Aplicacion\Inventario\VariantesDeServicio;
use App\Aplicacion\Supervisor\Supervisor;
use App\Modules\Configuracion\Models\ConfiguracionTenant;
use App\Modules\Crm\Models\Cliente;
use App\Modules\CuentasCobrar\Services\CuentasCobrarService;
use App\Modules\GiftCards\Models\GiftCard;
use App\Modules\GiftCards\Services\GiftCardService;
use App\Modules\Inventario\Dtos\MovimientoInventarioDto;
use App\Modules\Inventario\Support\ReglasVariante;
use App\Modules\NotasCredito\Models\NotaCredito;
use App\Modules\NotasCredito\Services\NotaCreditoService;
use App\Modules\Nucleo\Dtos\OperacionSupervisorDto;
use App\Modules\Nucleo\Models\MetodoPago;
use App\Modules\Nucleo\Models\Terminal;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Services\Planes;
use App\Modules\Nucleo\Support\AccionSupervisor;
use App\Modules\Nucleo\Support\Dinero;
use App\Modules\Nucleo\Support\ReglasMetodoPago;
use App\Modules\Precios\Exceptions\CuponInvalidoException;
use App\Modules\Precios\Models\Cupon;
use App\Modules\Precios\Services\PricingService;
use App\Modules\Precios\Support\Carrito;
use App\Modules\Precios\Support\ContextoPrecio;
use App\Modules\Precios\Support\LineaCarrito;
use App\Modules\Tpv\Dtos\CrearVentaDto;
use App\Modules\Tpv\Dtos\LineaVentaDto;
use App\Modules\Tpv\Dtos\PagoDto;
use App\Modules\Tpv\Exceptions\CreditoNoDisponibleException;
use App\Modules\Tpv\Exceptions\CreditoRequiereClienteException;
use App\Modules\Tpv\Exceptions\VentaSuspendidaNoDisponibleException;
use App\Modules\Tpv\Exceptions\VentaTotalNegativoException;
use App\Modules\Tpv\Models\Venta;
use App\Modules\Tpv\Models\VentaSuspendida;
use App\Modules\Tpv\Services\VentaService;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

/**
 * Caso de uso de venta que cruza Tpv con GiftCards, NotasCredito y Precios
 * (ARQ-03): la orquestacion vive aqui y la Action es dueña de la transaccion.
 */
class RegistrarVenta
{
    public function __construct(
        private readonly VentaService $ventaService,
        private readonly RegistrarMovimiento $movimiento,
        private readonly BloqueosLotes $bloqueosLotes,
        private readonly GiftCardService $giftCardService,
        private readonly NotaCreditoService $notaCreditoService,
        private readonly PricingService $pricingService,
    ) {}

    /** Cuando la llama otra Action, el savepoint participa de su transacción y de su rollback. */
    public function ejecutar(CrearVentaDto $dto, Usuario $usuario, ?OperacionSupervisorDto $autorizacion = null, ?Terminal $terminal = null): Venta
    {
        $clienteId = $dto->clienteId;
        $items = array_map(
            fn (LineaVentaDto $linea) => [
                'variante_id' => $linea->varianteId,
                ...($linea->presentacionId === null ? [] : ['presentacion_id' => $linea->presentacionId]),
                'cantidad' => $linea->cantidad,
            ],
            $dto->items,
        );
        $pagos = array_map(
            fn (PagoDto $pago) => [
                'metodo_pago_id' => $pago->metodoPagoId,
                'monto' => $pago->monto,
                'efectivo_recibido' => $pago->efectivoRecibido,
            ],
            $dto->pagos,
        );
        $cuponCodigo = $dto->cuponCodigo;
        $descuentoManual = $dto->descuentoManual;
        $giftCardCodigo = $dto->giftCardCodigo;
        $notaCreditoId = $dto->notaCreditoId;

        $tenantId = $usuario->tenant_id;
        $sucursalContextoId = $usuario->getAttribute('sucursal_id');
        $planes = app(Planes::class);
        $plan = $planes->deTenant($tenantId);
        if (! $plan->incluye('clientes') && ! Cliente::sinTenant()->where('tenant_id', $tenantId)->whereKey($clienteId)->where('es_sistema', true)->exists()) {
            $planes->exigir($tenantId, 'clientes');
        }
        if (! empty($cuponCodigo)) {
            $planes->exigir($tenantId, 'cupones_promociones_mayoreo');
        }
        if (! empty($giftCardCodigo)) {
            $planes->exigirModulo($tenantId, 'gift_cards');
        }
        if ($notaCreditoId !== null) {
            $planes->exigirModulo($tenantId, 'notas_credito');
        }

        $cuponId = null;
        $descuentoCupon = 0.0;

        if (! empty($cuponCodigo)) {
            $cupon = Cupon::where('codigo', $cuponCodigo)->first();

            if (! $cupon) {
                throw new CuponInvalidoException($cuponCodigo);
            }

            $cuponId = $cupon->id;
        }

        $metodoPagoGiftCard = MetodoPago::sinTenant()->where('nombre', 'Gift Card')->first();
        $metodoPagoNotaCredito = MetodoPago::sinTenant()->where('nombre', 'Nota de Crédito')->first();

        foreach ($items as $item) {
            if ($item['cantidad'] <= 0) {
                throw new \InvalidArgumentException('La cantidad de cada linea debe ser mayor a cero.');
            }
        }
        $cotizacion = $this->pricingService->cotizar(new Carrito(array_map(static fn (array $item): LineaCarrito => new LineaCarrito($item['variante_id'], $item['cantidad'], $item['presentacion_id'] ?? null), $items), $cuponId && ! empty($cuponCodigo) ? $cuponCodigo : null), new ContextoPrecio($tenantId, $sucursalContextoId === null ? null : (int) $sucursalContextoId, $clienteId, CarbonImmutable::now(), $dto->listaPrecioId));
        $subtotal = $cotizacion->subtotal;
        $descuentoCupon = $cotizacion->cupon->descuento ?? 0.0;

        return DB::transaction(function () use (
            $items,
            $pagos,
            $usuario,
            $tenantId,
            $clienteId,
            $cuponId,
            $descuentoManual,
            $descuentoCupon,
            $giftCardCodigo,
            $notaCreditoId,
            $metodoPagoGiftCard,
            $metodoPagoNotaCredito,
            $subtotal,
            $dto,
            $autorizacion,
            $terminal,
        ) {
            $caja = CajaDeTerminal::bloquearAbierta($usuario, $terminal);
            $suspendida = null;
            if ($dto->ventaSuspendidaUlid !== null) {
                $suspendida = VentaSuspendida::query()
                    ->where('tenant_id', $tenantId)
                    ->where('sucursal_id', $usuario->getAttribute('sucursal_id'))
                    ->where('ulid', $dto->ventaSuspendidaUlid)
                    ->lockForUpdate()
                    ->first() ?? throw new VentaSuspendidaNoDisponibleException;
            }
            $cliente = ExigirClienteActivo::ejecutar($tenantId, $clienteId);
            // Después del bloqueo de la caja: en MySQL (REPEATABLE READ) la primera lectura simple
            // fija la foto de la transacción, y antes del bloqueo dejaría viejo el saldo de la caja.
            ReglasVariante::exigirActivas($tenantId, array_column($items, 'variante_id'));
            ReglasMetodoPago::exigirActivos($tenantId, array_column($pagos, 'metodo_pago_id'));
            $notaCredito = null;
            $totalEstimado = round($subtotal - $descuentoManual - $descuentoCupon, 2);
            if ($caja !== null && $totalEstimado < 0) {
                throw new VentaTotalNegativoException($subtotal, $descuentoManual, $descuentoCupon);
            }
            $configuracion = ConfiguracionTenant::query()->where('tenant_id', $tenantId)->first();
            $margen = $configuracion->margen_descuento_supervisor ?? ConfiguracionTenant::MARGEN_DESCUENTO_SUPERVISOR_DEFAULT;
            if (Dinero::desde(sprintf('%.2F', $descuentoManual))->comparar(Dinero::desde($margen)) > 0) {
                Supervisor::consumir($autorizacion, AccionSupervisor::DescuentoVenta);
            }
            $pagosExtra = [];
            $faltante = max(0.0, $totalEstimado);
            $montoNC = 0.0;

            if (! empty($giftCardCodigo) && $metodoPagoGiftCard) {
                $giftCard = GiftCard::query()->where('codigo', $giftCardCodigo)->lockForUpdate()->firstOrFail();
                $this->giftCardService->validarTarjetaParaPago($giftCard);
                $montoGiftCard = min((float) $giftCard->saldo_actual, $faltante);
                if ($montoGiftCard > 0) {
                    $this->giftCardService->descontarSaldoConTarjeta($giftCard, $montoGiftCard);
                    $pagosExtra[] = ['metodo_pago_id' => $metodoPagoGiftCard->id, 'monto' => $montoGiftCard];
                    $faltante = round($faltante - $montoGiftCard, 2);
                }
            }

            if ($faltante > 0 && $notaCreditoId !== null && $metodoPagoNotaCredito) {
                $notaCredito = NotaCredito::query()->whereKey($notaCreditoId)->lockForUpdate()->firstOrFail();
                $this->notaCreditoService->validarNotaParaPago($notaCredito);
                $montoNC = min((float) $notaCredito->saldo_disponible, $faltante);
                $pagosExtra[] = ['metodo_pago_id' => $metodoPagoNotaCredito->id, 'monto' => $montoNC];
            }

            $stocks = [];
            $variantes = array_values(array_unique(array_column($items, 'variante_id')));
            sort($variantes);
            $servicios = VariantesDeServicio::de($variantes, $tenantId);
            if ($caja !== null) {
                foreach (array_diff($variantes, $servicios->modelKeys()) as $varianteId) {
                    $stocks[$varianteId] = $this->movimiento->bloquearStock(new MovimientoInventarioDto($varianteId, (int) $usuario->getAttribute('sucursal_id'), 'salida', 1, 'venta', $usuario->id));
                }
            }

            VariantesDeServicio::confirmar($servicios);
            $lotes = $this->bloqueosLotes->paraStocks($stocks, $tenantId);

            $cuentas = $dto->montoCredito > 0 ? app(CuentasCobrarService::class) : null;
            if ($cuentas !== null) {
                app(Planes::class)->exigir($tenantId, 'credito_clientes');
                abort_unless($usuario->tienePermiso('ventas.credito'), 403, 'No tienes el permiso requerido: ventas.credito');
                if ($cliente->getAttribute('es_sistema')) {
                    throw new CreditoRequiereClienteException;
                }
                $limite = $cliente->getAttribute('limite_credito');
                if ($limite === null) {
                    throw new CreditoNoDisponibleException;
                }
                $situacion = $cuentas->situacionDeCredito($cliente);
                $monto = Dinero::desde(sprintf('%.2F', $dto->montoCredito));
                if ($situacion['tiene_vencidas'] || $monto->sumar(Dinero::desde($situacion['saldo_pendiente']))->comparar(Dinero::desde((string) $limite)) > 0) {
                    Supervisor::consumir(
                        $autorizacion,
                        AccionSupervisor::CreditoExcedido,
                        motivo: $situacion['tiene_vencidas'] ? 'cliente_con_cuentas_vencidas' : 'limite_credito_excedido',
                    );
                }
            }

            $venta = $this->ventaService->registrarVentaConBloqueos(
                [
                    'tenant_id' => $tenantId,
                    'sucursal_id' => $usuario->sucursal_id,
                    'usuario_id' => $usuario->id,
                    'cliente_id' => $clienteId,
                    'lista_precio_id' => $dto->listaPrecioId,
                    'cupon_id' => $cuponId,
                    'descuento_manual' => $descuentoManual,
                ],
                $items,
                array_merge($pagos, $pagosExtra),
                $caja,
                $stocks,
                folio: Folios::asignar($tenantId, (int) $usuario->getAttribute('sucursal_id'), 'V'),
                montoCredito: $dto->montoCredito,
                lotes: $lotes,
                costosServicios: VariantesDeServicio::costos($servicios, (int) $usuario->getAttribute('sucursal_id')),
            );

            if ($montoNC > 0 && $notaCredito !== null) {
                $this->notaCreditoService->usarEnVentaConNota($notaCredito, $venta->id, $montoNC);
            }

            if ($cuentas !== null) {
                $cuentas->crearDesdeVenta($venta, (int) ($cliente->getAttribute('dias_credito') ?? 30), sprintf('%.2F', $dto->montoCredito));
            }

            $suspendida?->delete();

            return $venta;
        });
    }
}
