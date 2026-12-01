import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { AbstractControl, FormArray, FormControl, FormGroup, FormsModule, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatCheckbox } from '@angular/material/checkbox';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { limitesDe } from '@nianva/api-contrato';
import { CambioListado, ColumnaListado, MetaListado, TablaComponent } from '@nianva/ui-data';
import { AlertComponent, SkeletonComponent, ToastService, conUmbral } from '@nianva/ui-feedback';
import { CampoComponent, InputCantidadComponent, aplicarErroresServidor } from '@nianva/ui-forms';
import { aCentavos, cantidadANumero, compararDinero, DineroPipe, CantidadPipe, FechaHoraPipe, multiplicarCantidades, multiplicarDinero, proporcionarDinero, restarDinero, sumarCantidades, sumarDinero } from '@nianva/ui-format';
import { DatosComponent, PantallaService, RegistroCabeceraComponent, SectionComponent } from '@nianva/ui-layout';
import { ModoRegistro, RegistroComponent } from '@nianva/ui-registro';
import { AuditLogViewerComponent, RecordTabConfig, RecordTabsComponent, erroresValidacion } from '@nianva/ui-shared';
import { Venta, VentaItemPayload, VentaPagoPayload, VentaService } from '@nianva/domain-tpv';
import { Devolucion, DevolucionFormPayload, DevolucionService, TipoDevolucion, TipoReembolso } from '@nianva/domain-devoluciones';
import { finalize } from 'rxjs';

import { IntentoOperacion } from '../../../../core/operaciones/intento-operacion';
import { AutorizacionSupervisorService } from '../../../../core/supervisor/autorizacion-supervisor.service';
import { LineasPagoCambio, LineasPagoComponent } from '../../../tpv/lineas-pago/lineas-pago.component';
import { LineasProductoCambio, LineasProductoComponent } from '../../../tpv/lineas-producto/lineas-producto.component';
import { ErrorNegocioTpv } from '../../../tpv/tpv-error.types';

interface LineaDevuelta {
  /** DAT-08: ulid de la línea de la venta origen. */
  venta_detalle_id?: string;
  factor: string;
  variante_id: number;
  etiqueta: string;
  cantidadMaxima: number;
  cantidad: number;
  vaAMerma: boolean;
  precioUnitario: string;
  importeEfectivo?: string;
}

/** Limites de cada linea devuelta del contrato de POST /devoluciones (UI-11b). */
const LINEA_DEVUELTA = limitesDe('/devoluciones', 'post').items_devueltos.elemento;

/**
 * 0 es "esta linea no se devuelve" (no se envia); una linea que se envia pide al menos el minimo
 * del contrato. El error es `min`, como el de Validators.min.
 */
function cantidadDevuelta(control: AbstractControl<number>): ValidationErrors | null {
  const minimo = LINEA_DEVUELTA.cantidad.minimum;
  return control.value === 0 || control.value >= minimo ? null : { min: { min: minimo, actual: control.value } };
}

/**
 * Creacion de devolucion/cambio. Dos formas de entrar (ver el reporte,
 * punto 1): buscando la venta origen por su folio (DAT-07, `filtro_folio`),
 * o navegando aqui con `?venta_id=` (el ulid)
 * desde el boton "Devolver" en el detalle de una venta (ver
 * VentasListComponent en TPV) -- ambas terminan en el mismo estado: la
 * busqueda por folio resuelve el ulid y las dos cargan la venta con
 * cargarVenta().
 *
 * Reutiliza LineasProductoComponent (items nuevos de un cambio) y
 * LineasPagoComponent (pago de la diferencia) de TPV tal cual -- mismos
 * componentes que ya usan Venta/Apartados, sin adaptar nada.
 */
/**
 * Vista de registro de una devolucion/cambio -- General (venta origen,
 * items, diferencia, pagos, link a la venta sombra si es un cambio) y
 * Auditoria (@defer, patron de siempre). Sin acciones de escritura aqui
 * (a diferencia de Venta/Apartado): el catalogo de permisos sembrado
 * solo tiene devoluciones.ver/crear, no hay "anular"/"cancelar" una
 * devolucion ya registrada.
 *
 * Correccion UI-20: /nuevo y /:id comparten este registro. El alta conserva
 * busqueda, lineas, cambio, pagos y supervisor; la lectura deja los datos en
 * el cuerpo y solo Auditoria como pestaña.
 */
@Component({
  selector: 'nucleo-devoluciones-registro',
  standalone: true,
  imports: [
    AlertComponent,
    AuditLogViewerComponent,
    CampoComponent,
    CantidadPipe,
    DatosComponent,
    DineroPipe,
    FechaHoraPipe,
    FormsModule,
    InputCantidadComponent,
    LineasPagoComponent,
    LineasProductoComponent,
    MatButton,
    MatCheckbox,
    MatProgressSpinner,
    ReactiveFormsModule,
    RecordTabsComponent,
    RegistroCabeceraComponent,
    RegistroComponent,
    RouterLink,
    SectionComponent,
    SkeletonComponent,
    TablaComponent,
  ],
  templateUrl: './devoluciones-registro.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DevolucionesRegistroComponent implements OnInit {
  protected readonly compararDinero = compararDinero;
  protected readonly pantalla = inject(PantallaService);
  readonly formularioLineas = new FormGroup({ items_devueltos: new FormArray<FormGroup<{ cantidad: FormControl<number>; va_a_merma: FormControl<boolean> }>>([]) });
  protected readonly gruposLineas = this.formularioLineas.controls.items_devueltos;
  private readonly ruta = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly ventaService = inject(VentaService);
  private readonly devolucionService = inject(DevolucionService);
  private readonly toast = inject(ToastService);
  private readonly supervisor = inject(AutorizacionSupervisorService);
  /** API-07 y SEG-05: la llave y, si se reembolsa dinero, el token de la devolucion en curso. */
  private readonly intentoDevolucion = new IntentoOperacion();

  protected readonly id = this.ruta.snapshot.paramMap.get('id');
  protected readonly nuevo = this.id === null;
  protected readonly modo = signal<ModoRegistro>(this.nuevo ? 'edicion' : 'lectura');
  protected readonly estado = signal<'listo' | 'cargando' | 'error'>(this.nuevo ? 'listo' : 'cargando');
  protected readonly guardando = signal(false);

  /** DAT-07: el campo de búsqueda es el folio de la venta (por ejemplo, V-1-23). */
  protected readonly folioBusqueda = signal('');
  protected readonly ventaOrigen = signal<Venta | null>(null);
  protected readonly cargandoVenta = signal(false);

  protected readonly tipo = signal<TipoDevolucion>('devolucion');
  protected readonly lineasDevueltas = signal<LineaDevuelta[]>([]);
  protected readonly itemsNuevosActuales = signal<VentaItemPayload[]>([]);
  protected readonly montoCambio = signal(0);
  protected readonly motivo = signal('');
  protected readonly pagosActuales = signal<VentaPagoPayload[]>([]);
  protected readonly pagoCuadra = signal(false);
  protected readonly registrando = signal(false);
  protected readonly tipoReembolso = signal<TipoReembolso>('efectivo');

  protected readonly montoDevolucionEstimado = computed(() =>
    aCentavos(sumarDinero(...this.lineasDevueltas().filter((linea) => linea.cantidad > 0).map((linea) => linea.importeEfectivo !== undefined ? proporcionarDinero(linea.importeEfectivo, linea.cantidad, linea.cantidadMaxima) : multiplicarDinero(linea.precioUnitario, linea.cantidad)))) / 100,
  );

  /** Estimacion solo para feedback en vivo -- la diferencia real la calcula el backend al registrar. */
  protected readonly diferenciaEstimada = computed(() =>
    aCentavos(restarDinero(this.tipo() === 'cambio' ? this.montoCambio() : 0, this.montoDevolucionEstimado())) / 100,
  );

  /** Una linea va_a_merma=true NUNCA cuenta aqui -- ver DevolucionService, que ni siquiera la toca en InventarioService. */
  protected readonly unidadesRegresanAStock = computed(() =>
    cantidadANumero(sumarCantidades(...this.lineasDevueltas().filter((linea) => linea.cantidad > 0 && !linea.vaAMerma).map((linea) => multiplicarCantidades(linea.cantidad, linea.factor)))),
  );
  protected readonly unidadesMerma = computed(() =>
    cantidadANumero(sumarCantidades(...this.lineasDevueltas().filter((linea) => linea.cantidad > 0 && linea.vaAMerma).map((linea) => multiplicarCantidades(linea.cantidad, linea.factor)))),
  );
  protected readonly pagoNecesario = computed(() => aCentavos(this.diferenciaEstimada()) !== 0);
  protected readonly montoAPagar = computed(() => Math.abs(this.diferenciaEstimada()));
  // Solo importa cuando la tienda le debe dinero al cliente (diferencia<0)
  // -- DevolucionController::store() ignora tipo_reembolso en cualquier
  // otro caso. Si se elige 'nota_credito', crea una Nota de Credito por
  // monto_devolucion (ver el docblock de DevolucionNotaCreditoInfo).
  protected readonly requiereEleccionReembolso = computed(() => this.diferenciaEstimada() < 0);
  protected readonly ventaEsSombra = computed(() => this.ventaOrigen()?.es_venta_sombra === true);
  protected readonly rechazoPorVentaSombra = computed(() => this.ventaEsSombra() && this.tipo() === 'devolucion');
  protected readonly indicadorcargandoVenta = conUmbral(this.cargandoVenta);

  protected readonly devolucion = signal<Devolucion | null>(null);
  protected readonly tabs: RecordTabConfig[] = [{ label: 'Auditoría', icon: 'pi pi-history' }];
  protected readonly titulo = computed(() => {
    const actual = this.devolucion();
    if (actual === null) return 'Nueva devolución / cambio';
    return `${actual.tipo === 'cambio' ? 'Cambio' : 'Devolución'} ${actual.folio ?? 'sin folio'} — Venta ${actual.venta?.folio ?? 'sin folio'}`;
  });

  ngOnInit(): void {
    if (this.id !== null) {
      this.cargar();
      return;
    }

    const ventaIdParam = this.ruta.snapshot.queryParamMap.get('venta_id');
    if (ventaIdParam) {
      // DAT-08: el botón "Devolver" del detalle de la venta manda su ulid.
      this.cargarVenta(ventaIdParam);
    }
  }

  protected cargar(): void {
    // DAT-08: el parámetro de la ruta es el ulid; nunca Number().
    const id = this.id ?? '';
    this.estado.set('cargando');
    this.devolucionService.obtener(id).subscribe({
      next: (devolucion) => {
        this.devolucion.set(devolucion);
        this.estado.set('listo');
      },
      error: () => this.estado.set('error'),
    });
  }

  buscarVenta(): void {
    const folio = this.folioBusqueda().trim();
    if (!folio) return;

    this.cargandoVenta.set(true);
    this.ventaService.buscarPorFolio(folio).subscribe({
      next: (ulid) => {
        if (ulid === null) {
          this.cargandoVenta.set(false);
          this.toast.error('No se encontró la venta o no tienes permiso para verla.');
          return;
        }
        this.cargarVenta(ulid);
      },
      error: () => {
        this.cargandoVenta.set(false);
        this.toast.error('No se encontró la venta o no tienes permiso para verla.');
      },
    });
  }

  private cargarVenta(ulid: string): void {
    this.cargandoVenta.set(true);
    this.ventaOrigen.set(null);
    this.reiniciarLineas();

    this.ventaService.obtener(ulid).subscribe({
      next: (venta) => {
        this.ventaOrigen.set(venta);
        // El campo de búsqueda refleja el folio de la venta cargada (también la que llegó por ?venta_id=).
        this.folioBusqueda.set(venta.folio ?? '');
        this.lineasDevueltas.set(
          (venta.detalles ?? []).map((detalle) => ({
            variante_id: detalle.variante_id,
            ...((venta.detalles ?? []).some((d) => d.presentacion_nombre !== undefined) ? { venta_detalle_id: detalle.id } : {}),
            factor: detalle.factor ?? '1.000',
            etiqueta: `${detalle.variante?.producto_nombre ?? ''} (${detalle.variante?.nombre ?? ''})${detalle.presentacion_nombre ? ' — ' + detalle.presentacion_nombre : ''}`,
            cantidadMaxima: cantidadANumero(detalle.cantidad),
            cantidad: 0,
            vaAMerma: false,
            precioUnitario: detalle.precio_unitario,
            importeEfectivo: detalle.importe_efectivo ?? (detalle.presentacion_nombre ? detalle.subtotal : undefined),
          })),
        );
        this.gruposLineas.clear({ emitEvent: false });
        for (const linea of this.lineasDevueltas()) {
          const grupo = new FormGroup({
            cantidad: new FormControl(linea.cantidad, { nonNullable: true, validators: [Validators.required, cantidadDevuelta, Validators.max(linea.cantidadMaxima)] }),
            va_a_merma: new FormControl(linea.vaAMerma, { nonNullable: true }),
          });
          this.gruposLineas.push(grupo, { emitEvent: false });
          grupo.controls.cantidad.valueChanges.subscribe((valor) => {
            if (grupo.controls.cantidad.valid) this.actualizarCantidadDevuelta(this.gruposLineas.controls.indexOf(grupo), valor);
          });
          grupo.controls.va_a_merma.valueChanges.subscribe((valor) => this.actualizarMerma(this.gruposLineas.controls.indexOf(grupo), valor));
        }
        this.cargandoVenta.set(false);
      },
      error: () => {
        this.cargandoVenta.set(false);
        this.toast.error('No se encontró la venta o no tienes permiso para verla.');
      },
    });
  }

  cambiarVenta(): void {
    this.ventaOrigen.set(null);
    this.folioBusqueda.set('');
    this.reiniciarLineas();
  }

  cambiarTipo(tipo: TipoDevolucion): void {
    this.tipo.set(tipo);
    if (tipo === 'devolucion') {
      this.itemsNuevosActuales.set([]);
      this.montoCambio.set(0);
    }
  }

  actualizarCantidadDevuelta(indice: number, cantidad: number): void {
    this.lineasDevueltas.update((actuales) =>
      actuales.map((linea, i) => {
        if (i !== indice) return linea;
        const cantidadValida = Math.max(0, Math.min(cantidad, linea.cantidadMaxima));
        return { ...linea, cantidad: cantidadValida };
      }),
    );
    this.gruposLineas.at(indice)?.controls.cantidad.setValue(this.lineasDevueltas()[indice].cantidad, { emitEvent: false });
  }

  actualizarMerma(indice: number, vaAMerma: boolean): void {
    this.lineasDevueltas.update((actuales) => actuales.map((linea, i) => (i === indice ? { ...linea, vaAMerma } : linea)));
    this.gruposLineas.at(indice)?.controls.va_a_merma.setValue(vaAMerma, { emitEvent: false });
  }

  onLineasNuevasCambio(cambio: LineasProductoCambio): void {
    this.itemsNuevosActuales.set(cambio.items);
    this.montoCambio.set(cambio.subtotal);
  }

  onPagosCambio(cambio: LineasPagoCambio): void {
    this.pagosActuales.set(cambio.pagos);
    this.pagoCuadra.set(cambio.cuadra);
  }

  protected puedeRegistrar(): boolean {
    if (!this.ventaOrigen() || this.rechazoPorVentaSombra() || this.formularioLineas.invalid) return false;
    if (this.lineasDevueltas().every((linea) => linea.cantidad <= 0)) return false;
    if (this.tipo() === 'cambio' && this.itemsNuevosActuales().length === 0) return false;
    if (this.pagoNecesario() && !this.pagoCuadra()) return false;
    return true;
  }

  registrarDevolucion(): void {
    const venta = this.ventaOrigen();
    if (!venta || !this.puedeRegistrar()) return;

    this.registrando.set(true);
    const payload: DevolucionFormPayload = {
      venta_id: venta.id,
      tipo: this.tipo(),
      items_devueltos: this.lineasDevueltas()
        .filter((linea) => linea.cantidad > 0)
        .map((linea) => ({ variante_id: linea.variante_id, ...(linea.venta_detalle_id === undefined ? {} : { venta_detalle_id: linea.venta_detalle_id }), cantidad: linea.cantidad, va_a_merma: linea.vaAMerma })),
      items_nuevos: this.tipo() === 'cambio' ? this.itemsNuevosActuales() : undefined,
      pagos: this.pagoNecesario() ? this.pagosActuales() : [],
      motivo: this.motivo().trim() || null,
      tipo_reembolso: this.requiereEleccionReembolso() ? this.tipoReembolso() : null,
    };

    const indicesEnviados = this.lineasDevueltas().flatMap((linea, indice) => (linea.cantidad > 0 ? [indice] : []));
    // SEG-05 (F4-7): toda devolucion con reembolso en dinero pide supervisor; lo decide el servidor.
    this.supervisor
      .ejecutar(
        this.intentoDevolucion,
        { accion: 'devoluciones.reembolsar', recurso: venta.id, datos: { ...payload }, descripcion: `Reembolsar dinero de la venta ${venta.folio ?? 'sin folio'}` },
        (llave, token) => this.devolucionService.registrar(payload, llave, token),
      )
      // Si se cancela el dialogo del supervisor no hay respuesta: se libera el boton igual.
      .pipe(finalize(() => this.registrando.set(false)))
      .subscribe({
        next: ({ devolucion, notaCredito }) => {
          this.registrando.set(false);
          this.toast.success(notaCredito ? `Devolución registrada. Nota de crédito #${notaCredito.id} generada por $${notaCredito.monto_original}.` : 'Devolución registrada.');
          void this.router.navigate(['/devoluciones', devolucion.id]);
        },
        error: (error: HttpErrorResponse) => {
          this.registrando.set(false);
          const errores = Object.fromEntries(
            Object.entries(erroresValidacion(error)).map(([clave, mensajes]) => [
              clave.replace(/^items_devueltos\.(\d+)\./, (_, indice: string) => 'items_devueltos.' + indicesEnviados[Number(indice)] + '.'),
              mensajes,
            ]),
          );
          aplicarErroresServidor(this.formularioLineas, { error: { errors: errores } });
          const cuerpo = error.error as ErrorNegocioTpv | undefined;
          this.toast.error(cuerpo?.message ?? 'No se pudo registrar la devolución.');
        },
      });
  }

  private reiniciarLineas(): void {
    this.gruposLineas.clear({ emitEvent: false });
    this.lineasDevueltas.set([]);
    this.tipo.set('devolucion');
    this.itemsNuevosActuales.set([]);
    this.montoCambio.set(0);
    this.pagosActuales.set([]);
    this.pagoCuadra.set(false);
    this.tipoReembolso.set('efectivo');
    this.motivo.set('');
  }

  protected cancelar(): void {
    void this.router.navigate(['/devoluciones']);
  }

  protected etiquetaMetodosPago(pagos: { nombre: string | null }[] | undefined): string {
    if (!pagos || pagos.length === 0) return '—';
    return pagos.map((pago) => pago.nombre ?? 'Método eliminado').join(' + ');
  }

  /** Quita el signo por texto (no aritmetica) para no perder el formato "120.00". */
  protected montoAbsoluto(diferencia: string): string {
    return diferencia.startsWith('-') ? diferencia.slice(1) : diferencia;
  }

  protected readonly paginaLineas = signal<CambioListado>({ page: 1, rows: 25, sortField: null, sortOrder: null });
  protected readonly todasLineas = computed(() =>
    (this.devolucion()?.items ?? []).map((item) => ({
      ...item,
      productoTexto: (item.variante?.producto_nombre ?? '') + (item.variante?.nombre ? ' (' + item.variante.nombre + ')' : ''),
      tipoTexto: item.tipo === 'nuevo' ? 'Nuevo' : 'Devuelto',
      mermaTexto: item.va_a_merma ? 'Merma' : '',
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
    { tipo: 'texto', campo: 'tipoTexto', encabezado: 'Tipo' },
    { tipo: 'texto', campo: 'mermaTexto', encabezado: 'Destino' },
  ];
}
