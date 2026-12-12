import { ClienteService } from '@nianva/domain-crm';
import { CuentaCobrarService } from '@nianva/domain-cuentas-cobrar';
import { limitesDe } from '@nianva/api-contrato';
import { SesionActualService } from '@nianva/domain-sesion';
import { SelectorListaPrecioComponent } from '../../selector-lista-precio/selector-lista-precio.component';
import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  Injector,
  OnInit,
  ViewChild,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { AtajosTecladoComponent, AtajoTeclado } from '@nianva/ui-actions';
import { AlertComponent, ConfirmDialogService, SkeletonComponent } from '@nianva/ui-feedback';
import { FormActionsComponent, PantallaService, TactilComponent } from '@nianva/ui-layout';
import { ModalComponent } from '@nianva/ui-overlays';
import {
  BtnEnviarComponent,
  CampoComponent,
  InputDineroComponent,
  SelectFiltroComponent,
} from '@nianva/ui-forms';
import { aCentavos, CantidadPipe, DineroPipe, FechaHoraPipe } from '@nianva/ui-format';
import {
  EntidadSelectorComponent,
  ToastService,
  leerErrorNegocio,
  mensajeError,
} from '@nianva/ui-shared';

import { catchError, finalize, forkJoin, map, of, switchMap, tap, type Subscription } from 'rxjs';
import { CONSULTA_SALDO_GIFT_CARD } from '../../consulta-saldo-gift-card.token';
import { BUSCADOR_CLIENTE } from '../../../../core/buscadores-entidad.tokens';
import { esErrorNegocio } from '@nianva/ui-shared';
import { ImprimirDocumentoService } from '../../../../core/impresos/imprimir-documento.service';
import { AnchoTicketTerminalService } from '../../../../core/impresos/ancho-ticket-terminal.service';
import { IntentoOperacion } from '../../../../core/operaciones/intento-operacion';
import { AutorizacionSupervisorService } from '../../../../core/supervisor/autorizacion-supervisor.service';
import { NotaCreditoService } from '@nianva/domain-notas-credito';
import { CajaService, CajaSesion, CuponValidacionService, Venta, VentaFormPayload, VentaItemPayload, VentaPagoPayload, VentaService, type VentaSuspendida } from '@nianva/domain-tpv';
import {
  LineasPagoCambio,
  LineasPagoComponent,
} from '../../lineas-pago/lineas-pago.component';
import { CatalogoVentaComponent } from '../../catalogo-venta/catalogo-venta.component';
import { EditorLineasProductoComponent } from '../../lineas-producto/editor-lineas-producto.component';
import { ALMACEN_LINEAS_VENTA } from '../../lineas-producto/lineas-venta-almacen';
import { LineasProductoComponent } from '../../lineas-producto/lineas-producto.component';
import { LineaProductoEnCarrito, LineasProductoCambio } from '../../lineas-producto/lineas-producto.types';
import { AccionesEspacioVentaService } from '../../espacio-venta/acciones-espacio-venta.service';
import { VentaEnCursoService } from '../../venta-en-curso.service';

/**
 * Vista de venta: flujo de captura de punto de venta, no una lista+registro
 * como los modulos anteriores (ver el reporte, punto 1). Bloquea la
 * captura si no hay caja abierta para la sucursal del usuario (punto 2) --
 * la decision fue mostrar un panel explicativo con link a /tpv/caja en vez
 * de un guard de ruta, para que el mensaje sea claro en vez de un
 * redirect silencioso.
 *
 * El carrito (LineasProductoComponent) y las lineas de pago
 * (LineasPagoComponent) son componentes propios extraidos de aqui --
 * Apartados los reutiliza tal cual para "crear apartado" y "registrar
 * abono" respectivamente (ver el reporte del modulo Apartados). Este
 * componente solo orquesta: cliente, cupon (especifico de venta, no
 * aplica a apartados) y el registro final.
 */
@Component({
  selector: 'nucleo-venta',
  standalone: true,
  imports: [
    AlertComponent,
    FormsModule,
    SelectorListaPrecioComponent,
    RouterLink,
    EntidadSelectorComponent,
    CatalogoVentaComponent,
    EditorLineasProductoComponent,
    LineasProductoComponent,
    LineasPagoComponent,
    MatButton,
    SkeletonComponent,
    BtnEnviarComponent,
    CampoComponent,
    InputDineroComponent,
    SelectFiltroComponent,
    CantidadPipe,
    DineroPipe,
    FechaHoraPipe,
    AtajosTecladoComponent,
    FormActionsComponent,
    TactilComponent,
    ModalComponent,
  ],
  providers: [{ provide: ALMACEN_LINEAS_VENTA, useExisting: VentaEnCursoService }],
  templateUrl: './venta.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VentaComponent implements OnInit {
  private readonly cajaService = inject(CajaService);
  private readonly ventaService = inject(VentaService);
  private readonly cuponValidacionService = inject(CuponValidacionService);
  private readonly notaCreditoService = inject(NotaCreditoService);
  private readonly toast = inject(ToastService);
  private readonly confirmar = inject(ConfirmDialogService);
  private confirmandoDescarte = false;
  private readonly supervisor = inject(AutorizacionSupervisorService);
  private readonly anchoTicketTerminal = inject(AnchoTicketTerminalService);
  /** UI-12: el ticket de la venta recién registrada, con el ancho de papel de esta terminal. */
  protected readonly impresion = inject(ImprimirDocumentoService);
  /**
   * API-07 y SEG-05: llave y token de la venta en curso. Si el carrito, el pago o el descuento
   * cambian, el cuerpo es otro: llave nueva y el token del supervisor se descarta.
   */
  private readonly intentoVenta = new IntentoOperacion();
  protected readonly buscadorCliente = inject(BUSCADOR_CLIENTE);
  @ViewChild(LineasProductoComponent)
  private lineasProductoRef!: LineasProductoComponent;
  @ViewChild(LineasPagoComponent) private lineasPagoRef!: LineasPagoComponent;
  @ViewChild('abrirCarritoBoton', { read: ElementRef }) private abrirCarritoRef?: ElementRef<HTMLButtonElement>;
  @ViewChild('cerrarCarritoBoton', { read: ElementRef }) private cerrarCarritoRef?: ElementRef<HTMLButtonElement>;
  @ViewChild('confirmacion') private confirmacionRef?: ElementRef<HTMLElement>;
  private readonly injector = inject(Injector);
  protected readonly pantalla = inject(PantallaService);
  /** Limites del contrato (UI-11b). El codigo de cupon mide lo que acepta el catalogo de cupones. */
  protected readonly limitesSuspension = limitesDe('/ventas/suspendidas', 'post');
  protected readonly limitesVenta = limitesDe('/ventas', 'post');
  protected readonly limitesCupon = limitesDe('/cupones', 'post');
  /** UI-17: los atajos de onAtajoTeclado(), documentados en pantalla. */
  protected readonly atajos: readonly AtajoTeclado[] = [
    { teclas: ['F2'], accion: 'Buscar producto' },
    { teclas: ['F4', 'F9'], accion: 'Cobrar' },
    { teclas: ['Esc'], accion: 'Cancelar línea' },
  ];
  protected readonly suspendidasAbiertas = signal(false);
  protected readonly suspensionAbierta = signal(false);
  protected readonly etiquetaSuspension = signal('');
  protected readonly operandoSuspendidas = signal(false);
  protected readonly errorSuspendidas = signal<string | null>(null);
  protected readonly suspendidas = signal<Array<{ venta: VentaSuspendida; total: string | null }> | null>(null);
  private readonly totalesSuspendidos = new Map<string, number>();
  protected readonly puedeRetomarSuspendidas = computed(() => (this.sesionActual.sesion()?.permisos.includes('ventas.crear') ?? false) && this.featureDisponible('tpv'));
  protected readonly puedeSuspender = computed(() => (this.sesionActual.sesion()?.permisos.includes('ventas.suspender') ?? false) && this.featureDisponible('tpv')
    && this.ventaEnCurso.suspendidaId() === null);

  protected readonly cargandoCaja = signal(true);
  protected readonly cajaAbierta = signal<CajaSesion | null>(null);
  protected readonly errorCaja = signal<string | null>(null);
  protected readonly sinTerminal = computed(() => {
    const sesion = this.sesionActual.sesion();
    return sesion !== null && sesion.terminal === null;
  });
  private readonly sesionActual = inject(SesionActualService);
  private readonly ventaEnCurso = inject(VentaEnCursoService);
  private readonly accionesEspacio = inject(AccionesEspacioVentaService);
  protected readonly configuracionTpv = computed(() => this.sesionActual.sesion()?.tpv ?? undefined);
  protected readonly anchoCarrito = computed(() => {
    const ancho = this.configuracionTpv()?.ancho_carrito ?? 34;
    const { minimum, maximum } = limitesDe('/terminales/{terminal}/configuracion-tpv', 'put').ancho_carrito;
    return `${Math.max(minimum, Math.min(maximum, ancho))}%`;
  });
  protected readonly vistaCatalogoElegida = this.ventaEnCurso.vistaCatalogoElegida;
  protected readonly clientesConcedidos = computed(() => this.featureDisponible('clientes'));
  protected readonly ofertasConcedidas = computed(() => this.featureDisponible('cupones_promociones_mayoreo'));
  private readonly consultaSaldoGiftCard = inject(CONSULTA_SALDO_GIFT_CARD, { optional: true });
  private readonly destruir = inject(DestroyRef);
  private consultaGiftCardEnCurso?: Subscription;
  protected readonly consultandoGiftCard = signal(false);
  protected readonly errorGiftCard = signal<string | null>(null);
  private readonly giftCardVerificada = signal<{ codigo: string; saldo: string } | null>(null);
  protected readonly giftCardsConcedidas = computed(() => this.moduloDisponible('gift_cards'));
  protected readonly puedeElegirLista = computed(
    () =>
      this.sesionActual.sesion()?.permisos.includes('precios.elegir_lista') ??
      false,
  );
  protected get listaPrecioId() { return this.ventaEnCurso.listaPrecioId; }
  protected get clienteId() { return this.ventaEnCurso.clienteId; }
  // -- Carrito (delegado a LineasProductoComponent) --
  // Correccion H5-1: ahora delega en VentaEnCursoService y en el editor separado.
  protected readonly itemsActuales = signal<VentaItemPayload[]>([]);
  protected readonly subtotal = signal(0);
  protected readonly carritoAbierto = signal(false);
  protected readonly cobroAbierto = signal(false);
  protected readonly cajaBloqueada = signal(false);
  protected readonly ventaAngosta = computed(() => this.pantalla.ventaAngosta?.() ?? false);
  // -- Cupon --
  protected get cuponCodigo() { return this.ventaEnCurso.cuponCodigo; }
  protected get cuponAplicado() { return this.ventaEnCurso.cuponAplicado; }
  protected readonly validandoCupon = signal(false);
  // -- Descuento manual (SEG-05) --
  // Importe en MXN, como lo recibe el servidor (`descuento_manual`), de 0 al subtotal. Arriba del
  // margen que fija el servidor, la venta pide un supervisor (`ventas.descuento`).
  protected get descuentoManual() { return this.ventaEnCurso.descuentoManual; }
  protected readonly descuentoAbierto = signal(false);
  protected readonly errorDescuento = signal<string | null>(null);
  @ViewChild('entradaDescuento', { read: ElementRef }) private entradaDescuento?: ElementRef<HTMLElement>;

  protected alternarDescuento(): void {
    this.descuentoAbierto.update((abierto) => !abierto);
    if (this.descuentoAbierto()) {
      afterNextRender(() => this.entradaDescuento?.nativeElement.querySelector('input')?.focus(), { injector: this.injector });
    }
  }

  protected editarDescuento(valor: number | null): void {
    this.descuentoManual.set(valor);
    this.errorDescuento.set(null);
  }

  private mostrarErrorDescuento(error: unknown): void {
    if (!(error instanceof HttpErrorResponse)) return;
    const negocio = leerErrorNegocio(error);
    if (negocio?.codigo === 'venta_total_negativo' && (this.descuentoManual() ?? 0) > 0) {
      this.errorDescuento.set(negocio.mensaje || 'El descuento supera el subtotal.');
    } else if (negocio?.codigo === 'supervisor_requerido' && negocio.contexto['accion'] !== 'ventas.credito_excedido') {
      this.errorDescuento.set(negocio.mensaje || 'El descuento requiere autorización de un supervisor.');
    } else {
      const mensajes: unknown = error.error?.errors?.descuento_manual;
      if (!Array.isArray(mensajes) || typeof mensajes[0] !== 'string') return;
      this.errorDescuento.set(mensajes[0]);
    }
    this.descuentoAbierto.set(true);
  }

  protected readonly descuentoValido = computed(() => {
    const descuento = this.descuentoManual();
    return descuento === null || (descuento >= 0 && aCentavos(descuento) <= aCentavos(this.subtotal()));
  });
  protected readonly total = computed(() => Math.max(0, aCentavos(this.subtotal()) - aCentavos(this.cuponAplicado()?.descuento ?? 0) - aCentavos(this.descuentoValido() ? (this.descuentoManual() ?? 0) : 0)) / 100);
  // -- Gift Card --
  // VentaController::store() no lee un monto para la gift card: aplica
  // min(saldo_actual, total) automaticamente y no hay endpoint para
  // consultar el saldo por codigo antes de cobrar. `giftCardMontoEstimado`
  // es SOLO una estimacion local del cajero (lo que espera que la gift
  // card cubra) para calcular cuanto falta en metodos de pago tradicionales
  // -- si la estimacion no coincide con el saldo real, el backend rechaza
  // con pago_no_cuadra y el cajero ajusta.
  // UI19-H5-9b: cuando hay acceso al endpoint B6 se consulta el saldo real; el estimado queda para el flujo anterior.
  protected get giftCardCodigo() { return this.ventaEnCurso.giftCardCodigo; }
  protected get giftCardMontoEstimado() { return this.ventaEnCurso.giftCardMontoEstimado; }
  protected readonly puedeConsultarGiftCard = computed(() => this.consultaSaldoGiftCard !== null
    && this.sesionActual.sesion() !== null
    && this.sesionActual.visible('gift_cards.consultar_saldo', 'gift_cards', 'gift_cards'));
  protected readonly saldoGiftCard = computed(() => {
    const verificada = this.giftCardVerificada();
    return verificada?.codigo === this.giftCardCodigo().trim() ? verificada.saldo : null;
  });
  private readonly giftCardPendienteDeVerificar = computed(() => this.puedeConsultarGiftCard()
    && this.giftCardCodigo().trim() !== ''
    && this.saldoGiftCard() === null);
  protected readonly montoGiftCard = computed(() => {
    if (!this.giftCardCodigo().trim()) return 0;
    if (!this.puedeConsultarGiftCard()) return this.giftCardMontoEstimado() ?? 0;
    return Math.min(aCentavos(this.saldoGiftCard() ?? 0), aCentavos(this.total())) / 100;
  });
  // -- Nota de Credito --
  // A diferencia de la gift card, aqui si se conoce el saldo real de
  // antemano (NotaCreditoService.activasPorCliente ya lo trae), asi que el
  // monto a aplicar se calcula exacto, sin que el cajero tenga que adivinar.
  // DAT-08: ulid de la nota de crédito elegida.
  protected get notasCreditoDisponibles() { return this.ventaEnCurso.notasCreditoDisponibles; }
  protected get notaCreditoSeleccionadaId() { return this.ventaEnCurso.notaCreditoSeleccionadaId; }
  protected get notasCreditoOpciones() { return this.ventaEnCurso.notasCreditoOpciones; }
  // Sin nota de credito es una opcion mas: el select de libs/ui no tiene boton de limpiar.
  protected get opcionesNotaCredito() { return this.ventaEnCurso.opcionesNotaCredito; }
  protected readonly montoNotaCredito = computed(() => {
    const faltante = Math.max(0, aCentavos(this.total()) - aCentavos(this.montoGiftCard()));
    return Math.min(aCentavos(this.ventaEnCurso.montoNotaCredito()), faltante) / 100;
  });
  // Lo que le queda por cubrir a LineasPagoComponent (efectivo/tarjeta/etc)
  // despues de restar lo que se espera cubrir con gift card + nota de
  // credito.
  private readonly saldoPorCubrir = computed(() => {
    return Math.max(0, aCentavos(this.total()) - aCentavos(this.montoGiftCard()) - aCentavos(this.montoNotaCredito())) / 100;
  });
  protected readonly creditoCliente = signal<{ disponible: string; dias: number; vencidas: boolean } | null>(null);
  protected readonly aCredito = signal(false);
  protected readonly anticipoCredito = signal<number | null>(null);
  protected readonly errorCredito = signal<string | null>(null);
  private readonly anticipoValido = computed(() => {
    const anticipo = aCentavos(this.anticipoCredito() ?? 0);
    return !this.aCredito() || (this.creditoCliente() !== null && anticipo >= 0 && anticipo < aCentavos(this.saldoPorCubrir()));
  });
  protected readonly montoCredito = computed(() => this.aCredito() && this.anticipoValido()
    ? (aCentavos(this.saldoPorCubrir()) - aCentavos(this.anticipoCredito() ?? 0)) / 100
    : 0);
  protected readonly montoObjetivoPago = computed(() => this.aCredito() && this.anticipoValido()
    ? this.anticipoCredito() ?? 0
    : this.saldoPorCubrir());

  // -- Pagos (delegado a LineasPagoComponent) --
  protected readonly pagosActuales = signal<VentaPagoPayload[]>([]);
  protected readonly pagado = computed(() => this.pagosActuales().reduce((suma, pago) => suma + aCentavos(pago.monto), 0) / 100);
  protected readonly pendientePago = computed(() => {
    const pagado = this.pagosActuales().reduce((suma, pago) => suma + aCentavos(pago.monto), 0);
    return Math.max(0, aCentavos(this.montoObjetivoPago()) - pagado) / 100;
  });
  protected readonly pagoCuadra = signal(false);
  protected readonly registrando = signal(false);
  protected readonly ventaRegistrada = signal<Venta | null>(null);
  protected readonly recibidoEfectivo = signal<number | null>(null);
  protected readonly montoEfectivo = signal(0);
  protected readonly cambioEfectivo = computed(() => (this.recibidoEfectivo() ?? 0) - this.montoEfectivo());
  protected readonly metodoPagoPredeterminadoId = computed(() => this.configuracionTpv()?.metodo_pago_predeterminado_id ?? null);
  protected readonly saldoNotaCredito = computed(() => {
    const nota = this.notasCreditoDisponibles().find((n) => n.id === this.notaCreditoSeleccionadaId());
    return nota ? Math.max(0, (aCentavos(nota.saldo_disponible) - aCentavos(this.montoNotaCredito())) / 100) : 0;
  });
  // Antes el boton "Registrar venta" solo miraba pagoCuadra() -- si el
  // cajero limpiaba el cliente despues de que el pago ya cuadraba, el
  // boton seguia habilitado pero registrarVenta() regresaba en silencio
  // (por el guard `clienteId === null` de mas abajo), sin feedback. Un
  // solo computed() centraliza la condicion real, y mensajeBloqueo()
  // explica cual falta mientras el usuario captura (regla de "feedback en
  // caliente", no solo al someter).
  protected readonly impuestoCotizado = this.ventaEnCurso.impuestoCotizado;
  protected readonly estadoCotizacion = this.ventaEnCurso.estadoCotizacion;
  protected readonly descuentosDeLineas = this.ventaEnCurso.descuentosDeLineas;
  protected readonly avisoRecotizacion = this.ventaEnCurso.avisoRecotizacion;
  protected readonly errorCotizacion = this.ventaEnCurso.errorCotizacion;

  private readonly cotizacionBloqueada = computed(() => {
    const estado = this.estadoCotizacion();
    return estado === 'cotizando' || estado === 'error' || estado === 'existencia_insuficiente';
  });

  protected readonly puedeRegistrar = computed(() => !this.cajaBloqueada() && !this.cotizacionBloqueada() && !this.consultandoGiftCard() && !this.giftCardPendienteDeVerificar() && this.anticipoValido() && this.pagoCuadra() && (!this.clientesConcedidos() || this.clienteId() !== null) && this.itemsActuales().length > 0 && this.descuentoValido() && (this.recibidoEfectivo() === null || this.cambioEfectivo() >= 0));
  protected readonly mensajeBloqueo = computed<string | null>(() => {
    if (this.cajaBloqueada()) return 'La caja se cerró o no está disponible.';
    if (this.itemsActuales().length === 0)
      return 'Agrega al menos un producto al carrito.';
    if (this.clientesConcedidos() && this.clienteId() === null)
      return 'Selecciona un cliente para continuar.';
    if (!this.descuentoValido())
      return 'El descuento debe estar entre $0 y el subtotal.';
    if (this.estadoCotizacion() === 'cotizando') return 'Actualizando la cotización.';
    if (this.cotizacionBloqueada()) return this.errorCotizacion() ?? 'Revisa la cotización para continuar.';
    if (this.giftCardPendienteDeVerificar()) return 'Consulta el saldo de la gift card o borra el código.';
    if (!this.anticipoValido()) return 'El anticipo debe ser menor al saldo por cubrir y el cliente debe tener crédito disponible para autorización.';
    if (!this.pagoCuadra()) return 'El pago todavía no cuadra con el total.';
    if (this.recibidoEfectivo() !== null && this.cambioEfectivo() < 0) return 'El efectivo recibido es menor que el monto en efectivo.';
    return null;
  });
  private featureDisponible(feature: string): boolean {
    const plan = this.sesionActual.sesion()?.plan;
    return plan === undefined || plan?.features.includes(feature) === true;
  }
  private moduloDisponible(modulo: string): boolean {
    const sesion = this.sesionActual.sesion();
    return sesion?.plan === undefined || sesion.modulos_activos.includes(modulo);
  }
  constructor() {
    effect((limpiar) => {
      const clienteId = this.clienteId();
      const abierta = this.cobroAbierto();
      const sesion = this.sesionActual.sesion();
      const puedeConsultar = sesion?.permisos.includes('ventas.credito')
        && sesion.modulos_activos.includes('cxc') && this.featureDisponible('credito_clientes');
      this.creditoCliente.set(null);
      this.aCredito.set(false);
      this.anticipoCredito.set(null);
      this.errorCredito.set(null);
      if (!abierta || !clienteId || !puedeConsultar) return;

      const clienteApi = this.injector.get(ClienteService);
      const cuentaApi = this.injector.get(CuentaCobrarService);
      const consulta = clienteApi.obtener(clienteId).pipe(
        switchMap(({ cliente }) => cliente.es_sistema || cliente.limite_credito == null
          ? of(null)
          : cuentaApi.creditoCliente(clienteId).pipe(map((credito) => ({
            disponible: credito.credito_disponible,
            vencidas: credito.tiene_cuentas_vencidas,
            dias: cliente.dias_credito ?? 30,
          })))),
      ).subscribe({
        next: (credito) => this.creditoCliente.set(credito),
        error: (error: unknown) => this.errorCredito.set(mensajeError(error, 'No se pudo consultar el crédito del cliente.')),
      });
      limpiar(() => consulta.unsubscribe());
    });
    effect(() => {
      if (this.ventaEnCurso.lineas().length === 0) return;
      this.itemsActuales.set(this.ventaEnCurso.itemsActuales());
      this.subtotal.set(this.ventaEnCurso.subtotal());
    });
    effect(() => {
      this.ventaEnCurso.establecerContexto(this.clienteId(), this.listaPrecioId());
    });
    this.accionesEspacio.buscar$.pipe(takeUntilDestroyed()).subscribe(() => this.focusBuscador());
    this.accionesEspacio.cobrar$.pipe(takeUntilDestroyed()).subscribe(() => this.intentarCobrar());
    this.accionesEspacio.cancelarLinea$.pipe(takeUntilDestroyed()).subscribe(() => this.cancelarLinea());
    this.accionesEspacio.cancelarVenta$.pipe(takeUntilDestroyed()).subscribe(() => this.cancelarVenta());
    this.accionesEspacio.agregarLinea$.pipe(takeUntilDestroyed()).subscribe((linea) => this.onLineaAgregada(linea));
  }
  ngOnInit(): void {
    this.cargarCaja();
    this.sembrarClientePorDefecto();
  }
  protected cargarCaja(): void {
    this.cargandoCaja.set(true);
    this.errorCaja.set(null);
    this.cajaService.actual({ errorEnPantalla: true }).subscribe({
      next: (estado) => {
        this.cajaAbierta.set(estado.sesion);
        this.cargandoCaja.set(false);
      },
      error: (error: unknown) => {
        this.errorCaja.set(mensajeError(error, 'No se pudo consultar la caja.'));
        this.cargandoCaja.set(false);
      },
    });
  }

  private sembrarClientePorDefecto(): void {
    // Default a "Publico General" si el usuario no elige un cliente --
    // ver ClienteObserver/TenantObserver en el backend, que siembra ese
    // cliente de sistema para cada tenant. Se resuelve buscandolo por
    // nombre (BuscadorEntidad no expone un metodo dedicado "cliente por
    // defecto") -- si por lo que sea no aparece, el campo queda vacio y
    // el usuario debe elegir un cliente a mano.
    if (!this.clientesConcedidos()) return;
    this.buscadorCliente.buscar('Publico General').subscribe((resultados) => {
      const publicoGeneral = resultados.find((r) => r.nombre === 'Publico General') ?? resultados[0];
      if (publicoGeneral && this.clienteId() === null) {
        this.onClienteSeleccionado(publicoGeneral.id);
      }
    });
  }
  /** Cambiar de cliente invalida las notas de credito ya listadas -- pertenecen al cliente anterior. */
  onClienteSeleccionado(clienteId: string | null): void {
    this.ventaEnCurso.clienteId.set(clienteId);
    this.ventaEnCurso.notaCreditoSeleccionadaId.set(null);
    this.notasCreditoDisponibles.set([]);
    if (clienteId === null || !this.moduloDisponible('notas_credito')) return;
    this.notaCreditoService.activasPorCliente(clienteId).subscribe({
      next: (notas) => this.notasCreditoDisponibles.set(notas),
      error: () => this.notasCreditoDisponibles.set([]),
    });
  }
  /**
   * Atajos de teclado del POS -- diferenciador explicito de esta skill
   * frente al resto de Núcleo (ver el reporte). Solo activos mientras se
   * esta capturando una venta (mismo guard que la plantilla:
   * cargandoCaja/cajaAbierta/ventaRegistrada), para no interferir con la
   * pantalla de bloqueo por caja cerrada ni con la de confirmacion.
   *
   * F2 busca producto, F4/F9 intentan cobrar (dos teclas para el mismo
   * gesto porque distintos teclados de POS mapean "cobrar" a una u otra),
   * ESC cancela la linea en curso (producto/variante/cantidad todavia sin
   * agregar al carrito -- ver LineasProductoComponent.cancelarLineaEnCurso()).
   */
  @HostListener('window:keydown', ['$event'])
  protected onAtajoTeclado(event: KeyboardEvent): void {
    if (this.cargandoCaja() || !this.cajaAbierta() || this.ventaRegistrada())
      return;
    // UI-17: un overlay abierto (sugerencias, lista de variantes o de metodos de pago) atiende su
    // tecla antes y la marca como atendida. Sin esta guarda, el Esc que cerraba la lista de
    // variantes tambien descartaba el producto elegido.
    if (event.defaultPrevented) return;
    switch (event.key) {
      case 'F2':
        event.preventDefault();
        this.lineasProductoRef.focusBuscador();
        break;
      case 'F4':
      case 'F9':
        event.preventDefault();
        this.intentarCobrar();
        break;
      case 'Escape':
        event.preventDefault();
        this.lineasProductoRef.cancelarLineaEnCurso();
        break;
    }
  }
  /** Mismo gesto que el boton "Registrar venta", pero con feedback explicito si algo falta (ver mensajeBloqueo()). */
  // H5-5: con el cobro cerrado, F4/F9 solo lo abren; registrar exige ver el cobro antes.
  protected intentarCobrar(): void {
    if (this.itemsActuales().length > 0 && !this.cobroAbierto()) return this.abrirCobro();
    if (this.puedeRegistrar()) return this.registrarVenta();
    const motivo = this.mensajeBloqueo();
    if (motivo) this.toast.warn(motivo);
  }
  onLineasCambio(cambio: LineasProductoCambio): void {
    this.itemsActuales.set(cambio.items);
    this.subtotal.set(cambio.subtotal);
    this.ventaEnCurso.subtotal.set(cambio.subtotal);
    // El cupon esta atado a un total que acaba de cambiar -- se pide
    // reaplicar a mano en vez de recalcularlo solo, para que el usuario
    // vea explicitamente el nuevo descuento.
    this.ventaEnCurso.cuponAplicado.set(null);
  }
  onLineaAgregada(linea: LineaProductoEnCarrito): void { this.ventaEnCurso.agregarLinea(linea); }
  onEditorCantidad(evento: { indice: number; cantidad: number }): void {
    this.ventaEnCurso.cambiarCantidad(evento.indice, evento.cantidad);
    this.ventaEnCurso.cuponAplicado.set(null);
  }
  onEditorQuitar(indice: number): void { this.ventaEnCurso.quitarLinea(indice); this.ventaEnCurso.cuponAplicado.set(null); }
  onListaPrecio(id: number | null): void { this.ventaEnCurso.listaPrecioId.set(id); }
  focusBuscador(): void { this.lineasProductoRef?.focusBuscador(); }
  protected cobrarDesdeResumen(): void {
    if (!this.carritoAbierto()) {
      this.abrirCarrito();
      return;
    }
    this.intentarCobrar();
  }

  protected abrirCobro(): void {
    this.cajaService.actual({ errorEnPantalla: true }).subscribe({
      next: (estado) => {
        this.cajaBloqueada.set(estado.sesion === null);
        this.cobroAbierto.set(true);
      },
      error: () => {
        this.cajaBloqueada.set(true);
        this.cobroAbierto.set(true);
      },
    });
  }

  // Cerrar no descarta nada: los pagos y el recibido siguen ahí al volver a abrir el cobro.
  protected cerrarCobro(): void {
    this.cobroAbierto.set(false);
  }

  protected abrirSuspendidas(): void {
    this.suspendidasAbiertas.set(true);
    this.cargarSuspendidas();
  }

  protected cargarSuspendidas(): void {
    this.operandoSuspendidas.set(true);
    this.errorSuspendidas.set(null);
    this.ventaService.listarSuspendidas().pipe(
      switchMap((ventas) => ventas.length === 0 ? of([]) : forkJoin(ventas.map((venta) =>
        this.cotizarSuspendida(venta).pipe(
          map(({ subtotal }) => ({ venta, total: subtotal })),
          catchError(() => of({ venta, total: null })),
        ),
      ))),
      takeUntilDestroyed(this.destruir),
      finalize(() => this.operandoSuspendidas.set(false)),
    ).subscribe({
      next: (ventas) => this.suspendidas.set(ventas),
      error: (error: unknown) => this.errorSuspendidas.set(mensajeError(error, 'No se pudieron cargar las ventas suspendidas.')),
    });
  }

  protected confirmarSuspension(): void {
    const items = this.ventaEnCurso.itemsActuales();
    const clienteId = this.clienteId();
    if (!this.puedeSuspender() || !items.length || this.operandoSuspendidas()) return;
    if (this.clientesConcedidos() && clienteId === null) return;

    this.operandoSuspendidas.set(true);
    const total = this.subtotal();
    this.ventaService.suspender({
      items,
      cliente_id: clienteId,
      lista_precio_id: this.listaPrecioId(),
      etiqueta: this.etiquetaSuspension().trim() || null,
    }).pipe(takeUntilDestroyed(this.destruir), finalize(() => this.operandoSuspendidas.set(false))).subscribe({
      next: (venta) => {
        this.totalesSuspendidos.set(venta.id, total);
        this.suspendidas.update((actuales) => [{ venta, total: total.toFixed(2) }, ...(actuales ?? [])]);
        this.suspensionAbierta.set(false);
        this.etiquetaSuspension.set('');
        this.reiniciarCarrito();
        this.sembrarClientePorDefecto();
        this.toast.success('Venta suspendida.');
      },
      error: (error: unknown) => this.toast.error(mensajeError(error, 'No se pudo suspender la venta.')),
    });
  }

  protected async retomarSuspendida(id: string, totalMostrado: string | null): Promise<void> {
    if (this.operandoSuspendidas() || !this.puedeRetomarSuspendidas()) return;
    if (this.itemsActuales().length && !await this.confirmar.confirm({
      header: 'Retomar venta',
      message: 'Se reemplazará el carrito actual. Suspéndelo primero si quieres conservarlo.',
      acceptLabel: 'Retomar',
    })) return;

    this.operandoSuspendidas.set(true);
    this.ventaService.obtenerSuspendida(id).pipe(
      switchMap((venta) => this.cotizarSuspendida(venta).pipe(map((cotizacion) => ({ venta, cotizacion })))),
      takeUntilDestroyed(this.destruir),
      finalize(() => this.operandoSuspendidas.set(false)),
    ).subscribe({
      next: ({ venta, cotizacion }) => {
        const anterior = this.totalesSuspendidos.get(id) ?? (totalMostrado === null ? null : Number(totalMostrado));
        this.reiniciarCarrito();
        this.ventaEnCurso.suspendidaId.set(id);
        this.onClienteSeleccionado(venta.cliente_id);
        this.listaPrecioId.set(venta.lista_precio_id);
        this.ventaEnCurso.establecerContexto(venta.cliente_id, venta.lista_precio_id);
        this.ventaEnCurso.lineas.set(venta.items.map(({ presentacion_id, cantidad, ...linea }) => ({
          ...linea, cantidad: Number(cantidad), presentacion_id: presentacion_id ?? undefined,
        })));
        this.ventaEnCurso.recotizar();
        if (anterior === null || aCentavos(anterior) !== aCentavos(cotizacion.subtotal)) {
          this.ventaEnCurso.avisoRecotizacion.set('Se recotizó la venta suspendida. Revisa los precios y el total antes de cobrar.');
        }
        this.suspendidasAbiertas.set(false);
      },
      error: (error: unknown) => this.toast.error(mensajeError(error, 'No se pudo retomar la venta.')),
    });
  }

  protected async descartarSuspendida(id: string): Promise<void> {
    if (this.operandoSuspendidas() || !await this.confirmar.confirm({
      header: 'Descartar suspendida',
      message: 'La venta suspendida se eliminará.',
      acceptLabel: 'Descartar',
      severity: 'danger',
    })) return;

    this.operandoSuspendidas.set(true);
    this.ventaService.descartarSuspendida(id).pipe(
      takeUntilDestroyed(this.destruir),
      finalize(() => this.operandoSuspendidas.set(false)),
    ).subscribe({
      next: () => {
        this.totalesSuspendidos.delete(id);
        this.suspendidas.update((ventas) => ventas?.filter(({ venta }) => venta.id !== id) ?? null);
      },
      error: (error: unknown) => this.toast.error(mensajeError(error, 'No se pudo descartar la venta suspendida.')),
    });
  }

  private cotizarSuspendida(venta: VentaSuspendida) {
    return this.ventaService.cotizar(
      venta.items.map(({ variante_id, presentacion_id, cantidad }) => ({ variante_id, presentacion_id, cantidad: Number(cantidad) })),
      { cliente_id: venta.cliente_id, lista_precio_id: venta.lista_precio_id },
    );
  }

  protected abrirCarrito(): void {
    this.carritoAbierto.set(true);
    afterNextRender(() => this.cerrarCarritoRef?.nativeElement.focus(), { injector: this.injector });
  }

  protected cerrarCarrito(): void {
    this.carritoAbierto.set(false);
    afterNextRender(() => this.abrirCarritoRef?.nativeElement.focus(), { injector: this.injector });
  }

  cancelarLinea(): void { this.lineasProductoRef?.cancelarLineaEnCurso(); }
  async cancelarVenta(): Promise<void> {
    if (this.itemsActuales().length === 0 || this.confirmandoDescarte || this.registrando()) return;
    this.confirmandoDescarte = true;
    const descartar = await this.confirmar.confirm({
      header: 'Descartar venta',
      message: 'Se quitarán las líneas capturadas de esta venta.',
      acceptLabel: 'Descartar',
      severity: 'danger',
    }).finally(() => { this.confirmandoDescarte = false; });
    if (!descartar || this.registrando()) return;
    this.ventaEnCurso.limpiar();
    this.lineasPagoRef?.reiniciar();
    this.recibidoEfectivo.set(null);
    this.itemsActuales.set([]);
    this.subtotal.set(0);
    this.descuentoAbierto.set(false);
    this.errorDescuento.set(null);
    this.toast.success('Venta cancelada.');
  }
  onPagosCambio(cambio: LineasPagoCambio): void {
    this.pagosActuales.set(cambio.pagos);
    this.pagoCuadra.set(cambio.cuadra && this.itemsActuales().length > 0);
    this.montoEfectivo.set(this.lineasPagoRef?.montoEfectivo() ?? 0);
  }
  aplicarCupon(): void {
    const codigo = this.cuponCodigo().trim();
    if (!codigo) return;
    this.validandoCupon.set(true);
    this.cuponValidacionService.validar(codigo, this.subtotal()).subscribe({
      next: (resultado) => {
        this.cuponAplicado.set(resultado);
        this.validandoCupon.set(false);
        this.toast.success('Cupón aplicado.');
      },
      error: (error: HttpErrorResponse) => {
        this.validandoCupon.set(false);
        this.cuponAplicado.set(null);
        this.toast.error(mensajeError(error, 'Cupón inválido.'));
      },
    });
  }
  quitarCupon(): void {
    this.cuponAplicado.set(null);
    this.cuponCodigo.set('');
  }
  cambiarCodigoGiftCard(codigo: string): void {
    this.consultaGiftCardEnCurso?.unsubscribe();
    this.giftCardVerificada.set(null);
    this.errorGiftCard.set(null);
    this.giftCardCodigo.set(codigo);
  }

  consultarGiftCard(): void {
    const codigo = this.giftCardCodigo().trim();
    if (!codigo || !this.consultaSaldoGiftCard || !this.puedeConsultarGiftCard() || this.consultandoGiftCard()) return;

    this.giftCardVerificada.set(null);
    this.errorGiftCard.set(null);
    this.consultandoGiftCard.set(true);
    this.consultaGiftCardEnCurso = this.consultaSaldoGiftCard.consultarSaldo(codigo)
      .pipe(takeUntilDestroyed(this.destruir), finalize(() => this.consultandoGiftCard.set(false)))
      .subscribe({
        next: ({ saldo, utilizable }) => {
          if (this.giftCardCodigo().trim() !== codigo) return;
          if (utilizable) this.giftCardVerificada.set({ codigo, saldo });
          else this.errorGiftCard.set('La gift card no se puede usar. Revisa el saldo o elige otro medio de pago.');
        },
        error: (error: unknown) => {
          if (this.giftCardCodigo().trim() !== codigo) return;
          this.errorGiftCard.set(esErrorNegocio(error, 'gift_card_saldo_no_disponible')
            ? 'Gift card no disponible. Verifica el código o elige otro medio de pago.'
            : mensajeError(error, 'No se pudo consultar el saldo de la gift card.'));
        },
      });
  }

  registrarVenta(): void {
    const clienteId = this.clienteId();
    if (!this.puedeRegistrar() || this.registrando()) return;
    this.registrando.set(true);
    const suspendida = this.ventaEnCurso.suspendidaId();
    const payload: VentaFormPayload = {
      ...(clienteId === null ? {} : { cliente_id: clienteId }),
      ...(this.listaPrecioId() !== null
        ? { lista_precio_id: this.listaPrecioId() }
        : {}),
      ...(suspendida === null ? {} : { venta_suspendida_id: suspendida }),
      items: this.itemsActuales(),
      pagos: this.pagosActuales(),
      ...(this.montoCredito() > 0 ? { monto_credito: this.montoCredito() } : {}),
      cupon_codigo: this.cuponAplicado()?.cupon.codigo ?? null,
      gift_card_codigo: this.puedeConsultarGiftCard() && this.montoGiftCard() <= 0
        ? null
        : this.giftCardCodigo().trim() || null,
      nota_credito_id: this.notaCreditoSeleccionadaId(),
      // Solo si hay descuento: sin el, el cuerpo es el mismo de siempre.
      ...(this.descuentoManual() ? { descuento_manual: this.descuentoManual() } : {}),
    };
    this.supervisor
      .ejecutar(
        this.intentoVenta,
        { accion: 'ventas.descuento', datos: { ...payload }, descripcion: 'Aplicar un descuento fuera del margen' },
        (llave, token) => this.ventaService.registrar(payload, llave, token).pipe(
          tap({ error: (error: unknown) => this.mostrarErrorDescuento(error) }),
        ),
      )
      // Si se cancela el dialogo del supervisor no hay respuesta: se libera el boton igual.
      .pipe(finalize(() => this.registrando.set(false)))
      .subscribe({
        next: (venta) => {
          this.registrando.set(false);
          this.cobroAbierto.set(false);
          if (suspendida !== null) {
            this.totalesSuspendidos.delete(suspendida);
            this.suspendidas.update((ventas) => ventas?.filter(({ venta }) => venta.id !== suspendida) ?? null);
          }
          this.reiniciarCarrito();
          // La impresión automática no depende de si se muestra la confirmación.
          if (this.configuracionTpv()?.impresion_automatica && this.impresion.disponible) this.imprimirTicket(venta);
          if (this.configuracionTpv()?.mostrar_confirmacion === false) {
            this.toast.success(`Venta ${venta.folio ?? 'sin folio'} registrada.`);
            this.nuevaVenta();
            return;
          }
          this.ventaRegistrada.set(venta);
          // UI-17: el formulario desaparece; el foco pasa a la confirmacion en lugar de perderse.
          afterNextRender(() => this.confirmacionRef?.nativeElement.focus(), { injector: this.injector });
        },
        error: (error: HttpErrorResponse) => {
          this.registrando.set(false);
          if (esErrorNegocio(error, 'caja_no_abierta')) {
            this.cajaBloqueada.set(true);
          }
          this.toast.error(esErrorNegocio(error, 'nota_credito_expirada') ? 'La nota de crédito está vencida. Elige otra o retírala.' : mensajeError(error, 'No se pudo registrar la venta.'));
        },
      });
  }
  /** Imprime el ticket desde la foto de la venta: no la registra ni la cobra otra vez. */
  imprimirTicket(venta: Venta): void {
    this.impresion.imprimir({ tipo: 'venta', venta: venta.id }, this.anchoTicketTerminal.ancho()).subscribe({
      next: () => this.toast.success('Impresión solicitada.'),
      error: () => this.toast.error('No se pudo solicitar la impresión.'),
    });
  }

  protected cambioDeVenta(venta: Venta): number {
    return (venta.metodos_pago ?? []).reduce((total, pago) => total + aCentavos(pago.cambio ?? 0), 0) / 100;
  }
  nuevaVenta(): void {
    this.ventaEnCurso.limpiar();
    this.ventaRegistrada.set(null);
    this.carritoAbierto.set(false);
    this.sembrarClientePorDefecto();
    // De vuelta a la captura, con el foco listo para el primer producto.
    afterNextRender(() => this.focusBuscador(), { injector: this.injector });
  }
  private reiniciarCarrito(): void {
    this.descuentoAbierto.set(false);
    this.errorDescuento.set(null);
    this.ventaEnCurso.limpiar();
    this.lineasPagoRef?.reiniciar();
    this.recibidoEfectivo.set(null);
    this.subtotal.set(0);
    this.itemsActuales.set([]);
    this.carritoAbierto.set(false);
  }
}