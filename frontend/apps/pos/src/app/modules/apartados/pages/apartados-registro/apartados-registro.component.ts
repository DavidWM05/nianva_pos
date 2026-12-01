import { HttpErrorResponse } from '@angular/common/http';
import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { provideNativeDateAdapter } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatInput } from '@angular/material/input';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { ActivatedRoute, Router } from '@angular/router';
import { CambioListado, ColumnaListado, MetaListado, TablaComponent } from '@nianva/ui-data';
import { SkeletonComponent, ToastService, conUmbral } from '@nianva/ui-feedback';
import { BtnEnviarComponent, CampoComponent, InputDineroComponent } from '@nianva/ui-forms';
import { aCentavos, DineroPipe, FechaPipe, restarDinero } from '@nianva/ui-format';
import { DatosComponent, FormActionsComponent, RegistroCabeceraComponent, SectionComponent } from '@nianva/ui-layout';
import { ModalComponent } from '@nianva/ui-overlays';
import { ModoRegistro, RegistroComponent } from '@nianva/ui-registro';
import { AuditLogViewerComponent, EntidadSelectorComponent, RecordTabConfig, RecordTabsComponent, mensajeError } from '@nianva/ui-shared';
import { Apartado, AbonoPagoPayload, ApartadoDetallePermisos, ApartadoItemPayload, ApartadoService, ResultadoCancelacion } from '@nianva/domain-apartados';
import { finalize } from 'rxjs';

import { BUSCADOR_CLIENTE } from '../../../../core/buscadores-entidad.tokens';
import { ImprimirDocumentoService } from '../../../../core/impresos/imprimir-documento.service';
import { PreferenciaTicketService } from '../../../../core/impresos/preferencia-ticket.service';
import { IntentoOperacion } from '../../../../core/operaciones/intento-operacion';
import { AutorizacionSupervisorService } from '../../../../core/supervisor/autorizacion-supervisor.service';
import { LineasPagoCambio, LineasPagoComponent } from '../../../tpv/lineas-pago/lineas-pago.component';
import { LineasProductoCambio, LineasProductoComponent } from '../../../tpv/lineas-producto/lineas-producto.component';

const PERMISOS_VACIOS: ApartadoDetallePermisos = { abonar: false, cancelar: false };

/**
 * Creacion de apartado -- mismo tratamiento de pantalla completa que la
 * venta de TPV (no un modal), y reutiliza literalmente
 * LineasProductoComponent (ver el reporte, punto 2): el carrito con
 * cotizacion real es identico al de una venta, la unica diferencia es
 * que aqui no hay cupon ni pago -- un apartado se crea sin cobrar nada,
 * los abonos se registran despues desde la vista de registro.
 */
/**
 * Vista de registro de un apartado -- General (datos + lineas), Abonos
 * (historial + "Registrar abono", reutiliza LineasPagoComponent de TPV
 * tal cual: mismo patron de pago mixto, solo cambia contra que monto
 * deben cuadrar los pagos -- aqui el monto del abono que el usuario
 * escribe, no el total de una venta), Auditoria (@defer, patron de
 * siempre). Sin creacion/edicion de lineas aqui -- eso vive en
 * ApartadoFormComponent (/apartados/nuevo).
 *
 * Correccion UI-20: el alta y la lectura comparten este registro. /nuevo usa
 * el carrito de LineasProductoComponent; /:id es solo lectura y las lineas se
 * consultan en el cuerpo. La pestana General desaparece; Abonos y Auditoria
 * siguen siendo contenido propio.
 */
@Component({
  selector: 'nucleo-apartados-registro',
  standalone: true,
  providers: [provideNativeDateAdapter()],
  imports: [
    AuditLogViewerComponent,
    BtnEnviarComponent,
    CampoComponent,
    DatosComponent,
    DineroPipe,
    EntidadSelectorComponent,
    FechaPipe,
    FormActionsComponent,
    FormsModule,
    InputDineroComponent,
    LineasPagoComponent,
    LineasProductoComponent,
    MatButton,
    MatDatepickerModule,
    MatInput,
    MatProgressSpinner,
    ModalComponent,
    NgTemplateOutlet,
    RecordTabsComponent,
    RegistroCabeceraComponent,
    RegistroComponent,
    SectionComponent,
    SkeletonComponent,
    TablaComponent,
  ],
  templateUrl: './apartados-registro.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ApartadosRegistroComponent implements OnInit {
  private readonly ruta = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly apartadoService = inject(ApartadoService);
  private readonly toast = inject(ToastService);
  private readonly supervisor = inject(AutorizacionSupervisorService);
  private readonly preferenciaTicket = inject(PreferenciaTicketService);
  /** UI-12: el comprobante de cada abono, desde su foto. */
  private readonly impresion = inject(ImprimirDocumentoService);

  // API-07: una llave por operacion; se conserva si el envio falla y se renueva al confirmar.
  private readonly intentoApartado = new IntentoOperacion();
  private readonly intentoAbono = new IntentoOperacion();
  private readonly intentoLiquidacion = new IntentoOperacion();
  private readonly intentoCancelacion = new IntentoOperacion();

  @ViewChild(LineasPagoComponent) private lineasPagoRef?: LineasPagoComponent;

  protected readonly id = this.ruta.snapshot.paramMap.get('id');
  protected readonly nuevo = this.id === null;
  protected readonly modo = signal<ModoRegistro>(this.nuevo ? 'edicion' : 'lectura');
  protected readonly estado = signal<'cargando' | 'error' | 'listo'>(this.nuevo ? 'listo' : 'cargando');
  protected readonly guardando = signal(false);

  protected readonly buscadorCliente = inject(BUSCADOR_CLIENTE);
  protected readonly clienteId = signal<string | null>(null);
  protected readonly itemsActuales = signal<ApartadoItemPayload[]>([]);
  protected readonly subtotal = signal(0);
  protected readonly fechaVencimiento = signal<Date | null>(null);
  protected readonly notas = signal('');

  protected readonly apartado = signal<Apartado | null>(null);
  protected readonly permisos = signal<ApartadoDetallePermisos>(PERMISOS_VACIOS);
  protected readonly titulo = computed(() => {
    const actual = this.apartado();
    if (actual === null) return 'Nuevo apartado';
    return `Apartado ${actual.folio ?? 'sin folio'} — ${actual.cliente?.nombre ?? 'Sin definir'}`;
  });

  protected readonly tabs: RecordTabConfig[] = [
    { label: 'Abonos', icon: 'pi pi-wallet' },
    { label: 'Auditoría', icon: 'pi pi-history' },
  ];

  protected readonly saldoPendiente = computed(() => {
    const actual = this.apartado();
    if (!actual) return 0;
    const saldo = restarDinero(actual.total, actual.total_abonado ?? '0.00');
    return Math.max(0, aCentavos(saldo)) / 100;
  });

  protected readonly puedeLiquidar = computed(() => this.apartado()?.estado === 'activo' && this.saldoPendiente() <= 0);

  // -- Registrar abono --
  protected readonly montoAbono = signal<number | null>(null);
  protected readonly pagosAbono = signal<AbonoPagoPayload[]>([]);
  protected readonly pagoAbonoCuadra = signal(false);
  protected readonly registrandoAbono = signal(false);

  // -- Liquidar --
  protected readonly liquidando = signal(false);

  // -- Cancelar --
  protected readonly mostrarCancelacion = signal(false);
  protected readonly motivoCancelacion = signal('');
  protected readonly cancelando = signal(false);
  protected readonly resultadoCancelacion = signal<ResultadoCancelacion | null>(null);

  ngOnInit(): void {
    if (!this.nuevo) {
      // DAT-08: el parámetro de la ruta es el ulid; nunca Number().
      this.cargar(this.id ?? '');
    }
  }

  protected cargar(id: string): void {
    this.estado.set('cargando');
    this.apartadoService.obtener(id).subscribe({
      next: ({ apartado, permisos }) => {
        this.apartado.set(apartado);
        this.permisos.set(permisos);
        this.estado.set('listo');
      },
      error: () => this.estado.set('error'),
    });
  }

  onLineasCambio(cambio: LineasProductoCambio): void {
    this.itemsActuales.set(cambio.items);
    this.subtotal.set(cambio.subtotal);
  }

  crearApartado(): void {
    const clienteId = this.clienteId();
    if (clienteId === null || this.itemsActuales().length === 0) return;

    this.guardando.set(true);
    const fecha = this.fechaVencimiento();
    const apartado = {
      cliente_id: clienteId,
      items: this.itemsActuales(),
      fecha_vencimiento: fecha ? fecha.toISOString().slice(0, 10) : null,
      notas: this.notas().trim() || null,
    };

    this.intentoApartado.ejecutar(apartado, (llave) => this.apartadoService.crear(apartado, llave)).subscribe({
      next: (creado) => {
        this.guardando.set(false);
        this.toast.success('Apartado creado.');
        void this.router.navigate(['/apartados', creado.id]);
      },
      error: (error: HttpErrorResponse) => {
        this.guardando.set(false);
        this.toast.error(error.error?.message ?? 'No se pudo crear el apartado.');
      },
    });
  }

  protected cancelar(): void {
    void this.router.navigate(['/apartados']);
  }

  protected etiquetaMetodosPago(pagos: { nombre: string | null }[]): string {
    if (pagos.length === 0) return '—';

    return pagos.map((p) => p.nombre ?? 'Método eliminado').join(' + ');
  }

  onPagosAbonoCambio(cambio: LineasPagoCambio): void {
    this.pagosAbono.set(cambio.pagos);
    this.pagoAbonoCuadra.set(cambio.cuadra);
  }

  registrarAbono(): void {
    const actual = this.apartado();
    const monto = this.montoAbono();
    if (!actual || monto === null || monto <= 0 || !this.pagoAbonoCuadra()) return;

    this.registrandoAbono.set(true);
    const abono = { monto, pagos: this.pagosAbono() };
    this.intentoAbono
      .ejecutar({ apartado: actual.id, ...abono }, (llave) => this.apartadoService.registrarAbono(actual.id, abono, llave))
      .subscribe({
        next: (actualizado) => {
          this.apartado.set(actualizado);
          this.montoAbono.set(null);
          this.lineasPagoRef?.reiniciar();
          this.registrandoAbono.set(false);
          this.toast.success('Abono registrado.');
        },
        error: (error: HttpErrorResponse) => {
          this.registrandoAbono.set(false);
          this.toast.error(mensajeError(error, 'No se pudo registrar el abono.'));
        },
      });
  }

  liquidar(): void {
    const actual = this.apartado();
    if (!actual || !this.puedeLiquidar()) return;

    this.liquidando.set(true);
    this.intentoLiquidacion.ejecutar({ apartado: actual.id }, (llave) => this.apartadoService.liquidar(actual.id, llave)).subscribe({
      next: (actualizado) => {
        this.apartado.set(actualizado);
        this.liquidando.set(false);
        this.toast.success('Apartado liquidado.');
      },
      error: (error: HttpErrorResponse) => {
        this.liquidando.set(false);
        this.toast.error(mensajeError(error, 'No se pudo liquidar el apartado.'));
      },
    });
  }

  abrirCancelacion(): void {
    this.motivoCancelacion.set('');
    this.mostrarCancelacion.set(true);
  }

  cerrarCancelacion(): void {
    this.mostrarCancelacion.set(false);
  }

  confirmarCancelacion(): void {
    const actual = this.apartado();
    const motivo = this.motivoCancelacion().trim();
    if (!actual || !motivo) return;

    this.cancelando.set(true);
    this.supervisor
      .ejecutar(
        this.intentoCancelacion,
        { accion: 'apartados.cancelar', recurso: actual.id, datos: { motivo }, descripcion: `Cancelar el apartado ${actual.folio ?? 'sin folio'}` },
        (llave, token) => this.apartadoService.cancelar(actual.id, motivo, llave, token),
      )
      // Si se cancela el dialogo del supervisor no hay respuesta: se libera el boton igual.
      .pipe(finalize(() => this.cancelando.set(false)))
      .subscribe({
        next: (resultado) => {
          this.apartado.set(resultado.apartado);
          this.resultadoCancelacion.set(resultado);
          this.cancelando.set(false);
          this.mostrarCancelacion.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.cancelando.set(false);
          this.toast.error(mensajeError(error, 'No se pudo cancelar el apartado.'));
        },
      });
  }

  cerrarResultadoCancelacion(): void {
    this.resultadoCancelacion.set(null);
  }

  protected readonly paginaLineas = signal<CambioListado>({ page: 1, rows: 25, sortField: null, sortOrder: null });
  protected readonly todasLineas = computed(() =>
    (this.apartado()?.detalles ?? []).map((detalle) => ({
      ...detalle,
      productoTexto: (detalle.variante?.producto_nombre ?? '') + (detalle.variante?.nombre ? ' (' + detalle.variante.nombre + ')' : ''),
    })),
  );
  protected readonly filasLineas = computed(() =>
    this.todasLineas().slice((this.paginaLineas().page - 1) * this.paginaLineas().rows, this.paginaLineas().page * this.paginaLineas().rows),
  );
  protected readonly metaLineas = computed<MetaListado>(() => ({
    total: this.todasLineas().length,
    page: this.paginaLineas().page,
    rows: this.paginaLineas().rows,
    filtros_aplicados: {},
    permisos: {},
  }));
  protected readonly columnasLineas: ColumnaListado<ReturnType<typeof this.todasLineas>[number]>[] = [
    { tipo: 'principal', campo: 'productoTexto', encabezado: 'Producto' },
    { tipo: 'cantidad', campo: 'cantidad', encabezado: 'Cantidad', unidad: 'unidad', unidadPlural: 'unidades' },
    { tipo: 'dinero', campo: 'precio_unitario', encabezado: 'Precio' },
    { tipo: 'dinero', campo: 'subtotal', encabezado: 'Subtotal' },
  ];

  protected readonly paginaAbonos = signal<CambioListado>({ page: 1, rows: 25, sortField: null, sortOrder: null });
  protected readonly todosAbonos = computed(() =>
    (this.apartado()?.abonos ?? []).map((abono) => ({ ...abono, metodosTexto: this.etiquetaMetodosPago(abono.pagos) })),
  );
  protected readonly filasAbonos = computed(() =>
    this.todosAbonos().slice((this.paginaAbonos().page - 1) * this.paginaAbonos().rows, this.paginaAbonos().page * this.paginaAbonos().rows),
  );
  protected readonly metaAbonos = computed<MetaListado>(() => ({
    total: this.todosAbonos().length,
    page: this.paginaAbonos().page,
    rows: this.paginaAbonos().rows,
    filtros_aplicados: {},
    permisos: {},
  }));
  protected readonly columnasAbonos: ColumnaListado<ReturnType<typeof this.todosAbonos>[number]>[] = [
    { tipo: 'fechaHora', campo: 'fecha', encabezado: 'Fecha' },
    { tipo: 'dinero', campo: 'monto', encabezado: 'Monto' },
    { tipo: 'texto', campo: 'metodosTexto', encabezado: 'Pago' },
    ...(this.impresion.disponible
      ? [{ tipo: 'acciones' as const, encabezado: 'Comprobante', acciones: () => [{ tipo: 'imprimir' as const }] }]
      : []),
  ];

  /** El comprobante del abono elegido, con el ancho de ticket de esta terminal. */
  protected imprimirAbono(abono: { id: string }): void {
    const actual = this.apartado();
    if (!actual) return;

    this.impresion.imprimir({ tipo: 'abono', apartado: actual.id, abono: abono.id }, this.preferenciaTicket.ancho()).subscribe({
      error: () => undefined,
    });
  }

  protected readonly indicadorliquidando = conUmbral(this.liquidando);
}
