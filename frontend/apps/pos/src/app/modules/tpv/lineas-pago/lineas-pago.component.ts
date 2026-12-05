import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnChanges, OnInit, Output, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButton, MatIconButton } from '@angular/material/button';
import { CampoComponent, SelectFiltroComponent, SelectFiltroOpcion } from '@nianva/ui-forms';
import { aCentavos, sumarDinero, DineroPipe } from '@nianva/ui-format';

import { MetodoPago, MetodoPagoService, VentaPagoPayload } from '@nianva/domain-tpv';

interface LineaPagoForm {
  metodo_pago_id: number | null;
  monto: number | null;
  propuesto?: true;
}

/**
 * Gift Card y Nota de Credito son metodos_pago reales (ver
 * MetodosPagoSeeder), pero VentaController::store() los procesa de forma
 * especial via `gift_card_codigo`/`nota_credito_id` (valida saldo/vigencia
 * y descuenta) -- si aparecieran aqui como una linea de pago generica mas,
 * el cajero podria "cobrar" con una gift card sin validar su codigo ni
 * descontar saldo real. Se excluyen de este selector generico; la pantalla
 * de venta los captura por separado (ver VentaComponent).
 */
const METODOS_EXCLUIDOS_DE_PAGO_GENERICO = ['Gift Card', 'Nota de Crédito'];

export interface LineasPagoCambio {
  pagos: VentaPagoPayload[];
  cuadra: boolean;
  suma: number;
}


/**
 * N lineas de metodo de pago + monto ("pago mixto"), extraido de
 * VentaComponent (TPV) -- lo reutiliza tal cual "Registrar abono" en la
 * vista de registro de un apartado (ver ApartadoDetalleComponent). La
 * unica diferencia entre ambos usos es contra que monto deben cuadrar
 * los pagos (el total de la venta vs. el monto del abono que el usuario
 * captura) -- por eso ese monto entra por @Input en vez de estar fijo.
 */
@Component({
  selector: 'nucleo-lineas-pago',
  standalone: true,
  imports: [FormsModule, MatButton, MatIconButton, CampoComponent, SelectFiltroComponent, DineroPipe],
  templateUrl: './lineas-pago.component.html',
  styleUrl: './lineas-pago.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LineasPagoComponent implements OnInit, OnChanges {
  private readonly metodoPagoService = inject(MetodoPagoService);

  @Input({ required: true }) montoObjetivo!: number;
  /** H5-5: el recibido se captura en el cobro y viaja en el pago de efectivo. */
  @Input() efectivoRecibido: number | null = null;
  /** H5-5: método con el que arranca el primer pago, si está en el catálogo. */
  @Input() metodoPredeterminadoId: number | null = null;
  @Input() proponerMontoEfectivo = false;
  @Output() cambio = new EventEmitter<LineasPagoCambio>();

  protected readonly metodosPago = signal<MetodoPago[]>([]);
  protected readonly opcionesMetodoPago = computed<SelectFiltroOpcion[]>(() =>
    this.metodosPago().map((metodo) => ({ label: metodo.nombre, value: metodo.id })),
  );
  protected readonly pagos = signal<LineaPagoForm[]>([{ metodo_pago_id: null, monto: null }]);

  // `montoObjetivo` es un @Input plano (no signal) -- un computed() que lo
  // leyera directamente NUNCA se recalcularia cuando cambia (computed()
  // solo trackea lecturas de signals, no propiedades planas), dejando
  // pagoCuadra() con el valor cacheado de la PRIMERA evaluacion para
  // siempre. Se refleja aqui en un signal propio (actualizado en
  // ngOnChanges) para que pagoCuadra si reaccione cuando el padre cambia
  // el monto objetivo (ej. el total de la venta cambia al agregar una
  // linea).
  private readonly montoObjetivoSignal = signal(0);

  protected readonly sumaPagos = computed(() =>
    aCentavos(sumarDinero(...this.pagos().map(pago => pago.monto ?? 0))) / 100,
  );
  protected readonly pagoCuadra = computed(() => aCentavos(this.sumaPagos()) === aCentavos(this.montoObjetivoSignal()));
  readonly montoEfectivo = computed(() => this.pagos().reduce((total, pago) => {
    const metodo = this.metodosPago().find((m) => m.id === pago.metodo_pago_id);
    return total + (metodo?.tipo === 'efectivo' ? aCentavos(pago.monto ?? 0) : 0);
  }, 0) / 100);

  ngOnInit(): void {
    this.metodoPagoService.listar().subscribe((metodos) => {
      this.metodosPago.set(metodos.filter((m) => !METODOS_EXCLUIDOS_DE_PAGO_GENERICO.includes(m.nombre)));
      this.aplicarMetodoPredeterminado();
      // Con los métodos ya cargados se sabe cuáles pagos son en efectivo.
      this.emitirCambio();
    });
  }

  ngOnChanges(): void {
    const anterior = this.montoObjetivoSignal();
    const objetivo = this.montoObjetivo ?? 0;
    this.montoObjetivoSignal.set(objetivo);
    if (this.proponerMontoEfectivo && objetivo !== anterior) this.reproponerEfectivo();
    this.emitirCambio();
  }

  agregarLineaPago(): void {
    this.pagos.update((actuales) => [...actuales, { metodo_pago_id: null, monto: null }]);
    this.emitirCambio();
  }

  quitarLineaPago(indice: number): void {
    this.pagos.update((actuales) => actuales.filter((_, i) => i !== indice));
    this.emitirCambio();
  }

  actualizarMetodoPago(indice: number, metodoPagoId: number): void {
    this.asignarMetodo(indice, metodoPagoId);
    this.emitirCambio();
  }

  actualizarMontoPago(indice: number, monto: number): void {
    this.pagos.update((actuales) => actuales.map((pago, i) => {
      if (i !== indice) return pago;
      const capturado = { ...pago, monto };
      delete capturado.propuesto;
      return capturado;
    }));
    this.emitirCambio();
  }

  /** Limpia las lineas de pago -- lo llama el padre (via ViewChild) tras registrar con exito. */
  reiniciar(): void {
    this.pagos.set([{ metodo_pago_id: null, monto: null }]);
    this.aplicarMetodoPredeterminado();
    this.emitirCambio();
  }

  /** Solo toca un primer pago todavía vacío: nunca cambia lo que el cajero ya eligió. */
  private aplicarMetodoPredeterminado(): void {
    const id = this.metodoPredeterminadoId;
    if (id === null || !this.metodosPago().some((m) => m.id === id)) return;
    const pagos = this.pagos();
    if (pagos.length === 1 && pagos[0].metodo_pago_id === null) this.asignarMetodo(0, id);
  }

  private asignarMetodo(indice: number, metodoPagoId: number): void {
    this.pagos.update((actuales) => actuales.map((pago, posicion) => {
      if (posicion !== indice) return pago;

      const actualizar = { ...pago, metodo_pago_id: metodoPagoId };
      if (!this.esEfectivo(metodoPagoId)) delete actualizar.propuesto;
      if (!this.proponerMontoEfectivo || pago.monto !== null || !this.esEfectivo(metodoPagoId)) {
        return actualizar;
      }

      const otrosCentavos = actuales.reduce((suma, otro, i) =>
        i !== indice && otro.metodo_pago_id !== null ? suma + aCentavos(otro.monto ?? 0) : suma, 0);
      const faltante = aCentavos(this.montoObjetivoSignal()) - otrosCentavos;
      actualizar.propuesto = true;
      if (faltante > 0) actualizar.monto = faltante / 100;
      return actualizar;
    }));
  }

  private reproponerEfectivo(): void {
    this.pagos.update((pagos) => {
      const capturado = pagos.reduce((suma, pago) =>
        !pago.propuesto && pago.metodo_pago_id !== null ? suma + aCentavos(pago.monto ?? 0) : suma, 0);
      let faltante = aCentavos(this.montoObjetivoSignal()) - capturado;
      return pagos.map((pago) => {
        if (!pago.propuesto) return pago;
        const monto = faltante > 0 ? faltante / 100 : null;
        faltante = 0;
        return { ...pago, monto };
      });
    });
  }

  private esEfectivo(metodoPagoId: number | null): boolean {
    return this.metodosPago().find((m) => m.id === metodoPagoId)?.tipo === 'efectivo';
  }

  private emitirCambio(): void {
    const completos = this.pagos().filter(
      (p): p is { metodo_pago_id: number; monto: number } => p.metodo_pago_id !== null && p.monto !== null,
    );
    // El recibido es uno solo para todo el efectivo: va en el primer pago en efectivo, menos lo que
    // cubren los demás pagos en efectivo. Así el cambio que calcula el servidor no se duplica.
    const primeroEnEfectivo = completos.findIndex((p) => this.esEfectivo(p.metodo_pago_id));
    const recibidoDelPrimero =
      this.efectivoRecibido === null || primeroEnEfectivo < 0
        ? null
        : (aCentavos(this.efectivoRecibido) - aCentavos(this.montoEfectivo()) + aCentavos(completos[primeroEnEfectivo].monto)) / 100;
    this.cambio.emit({
      pagos: completos.map((p, indice) => ({
        metodo_pago_id: p.metodo_pago_id,
        monto: p.monto,
        ...(indice === primeroEnEfectivo && recibidoDelPrimero !== null ? { efectivo_recibido: recibidoDelPrimero } : {}),
      })),
      cuadra: this.pagoCuadra(),
      suma: this.sumaPagos(),
    });
  }
}
