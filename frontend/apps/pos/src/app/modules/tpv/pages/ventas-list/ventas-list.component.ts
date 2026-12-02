import { limitesDe } from '@nianva/api-contrato';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import type { AccionEmitida } from '@nianva/ui-actions';
import {
  CambioListado,
  ColumnaListado,
  FiltroAplicado,
  FiltroBusquedaComponent,
  FiltroOrdenComponent,
  FiltroRangoComponent,
  FiltroRelacionComponent,
  FiltroSeleccionComponent,
  FilterBarComponent,
  FiltrosUrlService,
  MetaListado,
  OpcionFiltro,
  OpcionOrden,
  TablaComponent,
} from '@nianva/ui-data';
import { BtnEnviarComponent, CampoComponent } from '@nianva/ui-forms';
import { DineroPipe } from '@nianva/ui-format';
import { FormActionsComponent, PageComponent } from '@nianva/ui-layout';
import { ModalComponent } from '@nianva/ui-overlays';
import { DataTableLazyEvent, ToastService, esErrorNegocio, mensajeError, BuscadorEntidad } from '@nianva/ui-shared';
import { SesionActualService } from '@nianva/domain-sesion';
import { Subject, debounceTime, finalize, of, switchMap } from 'rxjs';

import { Venta, VentaService, VentasPermisos, FiltrosVentas } from '@nianva/domain-tpv';
import { IntentoOperacion } from '../../../../core/operaciones/intento-operacion';
import { AutorizacionSupervisorService } from '../../../../core/supervisor/autorizacion-supervisor.service';
import { BUSCADOR_METODO_PAGO, BUSCADOR_SUCURSAL } from '../../../../core/buscadores-entidad.tokens';

const PERMISOS_VACIOS: VentasPermisos = { anular: false };

type FilaVenta = Venta & { clienteTexto: string; pagoTexto: string };

const ESTADOS: OpcionFiltro[] = [
  { label: 'Completadas', value: 'completada' },
  { label: 'Anuladas', value: 'anulada' },
  { label: 'Todas', value: '' },
];

const ORDENES: OpcionOrden[] = [
  { label: 'Más recientes', campo: 'fecha', direccion: 'desc' },
  { label: 'Más antiguos', campo: 'fecha', direccion: 'asc' },
  { label: 'Total mayor a menor', campo: 'total', direccion: 'desc' },
  { label: 'Total menor a mayor', campo: 'total', direccion: 'asc' },
];

const CLAVES_URL = [
  'q',
  'filtro_estado',
  'filtro_fecha_desde',
  'filtro_fecha_hasta',
  'filtro_total_min',
  'filtro_total_max',
  'filtro_metodo_pago_id',
  'filtro_sucursal_id',
  'sort_field',
  'sort_order',
] as const;

const buscadorVacio: BuscadorEntidad = {
  buscar: () => of([]),
  obtener: (id: number) => of({ id, nombre: '#' + id }),
};

/**
 * Sin creacion/edicion aqui -- registrar una venta pasa por la pantalla
 * de captura (ver VentaComponent), esta lista solo consulta lo ya
 * registrado. "Ver detalle" navega a /tpv/ventas/:id (vista dedicada, ver
 * VentaDetalleComponent) -- ya no es un modal (ver el reporte del punto
 * 1). "Anular" SIGUE siendo un dialogo aqui, a proposito: no es un
 * formulario CRUD de la entidad (una venta no se "edita", solo cambia de
 * estado), es una accion puntual de una fila que pide un motivo en texto
 * -- por eso no reutiliza ConfirmDialogService (que solo soporta si/no) y
 * tiene su propio dialogo con textarea, igual que "Desactivar" en otras
 * listas usa su propio confirm().
 *
 * Corrección H6c1: los filtros viven en la URL y reutilizan ui-filtro-*.
 */
@Component({
  selector: 'nucleo-ventas-list',
  standalone: true,
  imports: [
    FormsModule,
    FilterBarComponent,
    FiltroBusquedaComponent,
    FiltroOrdenComponent,
    FiltroRangoComponent,
    FiltroRelacionComponent,
    FiltroSeleccionComponent,
    TablaComponent,
    CampoComponent,
    BtnEnviarComponent,
    FormActionsComponent,
    PageComponent,
    ModalComponent,
  ],
  templateUrl: './ventas-list.component.html',
  styleUrl: './ventas-list.component.scss',
  providers: [DineroPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VentasListComponent {
  private readonly ventaService = inject(VentaService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly supervisor = inject(AutorizacionSupervisorService);
  private readonly filtrosUrl = inject(FiltrosUrlService);
  private readonly dinero = inject(DineroPipe);
  private readonly sesion = inject(SesionActualService, { optional: true });
  /** API-07 y SEG-05: la llave y el token de la anulacion en curso. */
  private readonly intentoAnulacion = new IntentoOperacion();

  protected readonly buscadorMetodoPago =
    inject(BUSCADOR_METODO_PAGO, { optional: true }) ?? buscadorVacio;
  protected readonly buscadorSucursal =
    inject(BUSCADOR_SUCURSAL, { optional: true }) ?? buscadorVacio;

  protected readonly columnas: ColumnaListado<FilaVenta>[] = [
    { tipo: 'principal', campo: 'clienteTexto', encabezado: 'Cliente' },
    { tipo: 'dinero', campo: 'total', encabezado: 'Total', ordenable: true },
    { tipo: 'texto', campo: 'pagoTexto', encabezado: 'Pago' },
    { tipo: 'estado', campo: 'estado', encabezado: 'Estado', entidad: 'venta' },
    { tipo: 'fechaHora', campo: 'fecha', encabezado: 'Fecha', ordenable: true },
    {
      tipo: 'acciones',
      acciones: (fila) =>
        this.permisos().anular && fila.estado === 'completada'
          ? [{ tipo: 'ver' }, { tipo: 'anular' }]
          : [{ tipo: 'ver' }],
    },
  ];

  /** Limites del contrato de PATCH /ventas/{venta}/anular (UI-11b). */
  protected readonly limitesAnulacion = limitesDe('/ventas/{venta}/anular', 'patch');
  protected readonly ventas = signal<Venta[]>([]);
  protected readonly total = signal(0);
  protected readonly loading = signal(false);
  protected readonly permisos = signal<VentasPermisos>(PERMISOS_VACIOS);
  // Lo escrito en el buscador; `busqueda` toma el valor tras el debounce.
  // Correccion (UI19-H6c1a): `busquedaTexto` ya no existe; ui-filtro-busqueda emite a `busquedaSubject` y `busqueda` se actualiza tras el debounce, antes de cargar.
  protected readonly busqueda = signal('');
  protected readonly estados = ESTADOS;
  protected readonly ordenes = ORDENES;
  protected readonly estadoFiltro = signal('');
  protected readonly fechaDesde = signal<string | null>(null);
  protected readonly fechaHasta = signal<string | null>(null);
  protected readonly totalDesde = signal<number | null>(null);
  protected readonly totalHasta = signal<number | null>(null);
  protected readonly metodoPagoId = signal<number | null>(null);
  protected readonly metodoPagoNombre = signal<string | null>(null);
  protected readonly sucursalId = signal<number | null>(null);
  protected readonly sucursalNombre = signal<string | null>(null);
  protected readonly puedeFiltrarSucursal = computed(() => this.sesion?.visible('sucursales.todas') ?? true);
  private readonly filtrosAplicadosBackend = signal<Record<string, unknown>>({});

  private readonly ultimoEvento = signal<DataTableLazyEvent>({
    first: 0,
    rows: 25,
    sortField: null,
    sortOrder: null,
    filters: {},
  });
  private readonly busquedaSubject = new Subject<string>();
  private readonly carga = new Subject<DataTableLazyEvent>();

  protected readonly error = signal(false);
  protected readonly primeraCarga = signal(true);
  protected readonly estado = computed(() =>
    this.primeraCarga() && this.loading() ? 'cargando' : this.error() ? 'error' : 'listo',
  );
  protected readonly filas = computed<FilaVenta[]>(() =>
    this.ventas().map((venta) => ({
      ...venta,
      clienteTexto: venta.cliente?.nombre ?? '—',
      pagoTexto: this.etiquetaMetodosPago(venta),
    })),
  );
  protected readonly resumenFiltros = computed<FiltroAplicado[]>(() => {
    const filtros: FiltroAplicado[] = [];
    if (this.estadoFiltro() === 'completada') filtros.push({ etiqueta: 'Completadas', valor: '' });
    if (this.estadoFiltro() === 'anulada') filtros.push({ etiqueta: 'Anuladas', valor: '' });
    if (this.busqueda().trim()) filtros.push({ etiqueta: 'búsqueda', valor: '«' + this.busqueda().trim() + '»' });
    if (this.fechaDesde() !== null) filtros.push({ etiqueta: 'fecha desde', valor: this.fechaDesde()! });
    if (this.fechaHasta() !== null) filtros.push({ etiqueta: 'fecha hasta', valor: this.fechaHasta()! });
    if (this.totalDesde() !== null && this.totalHasta() !== null) {
      filtros.push({ etiqueta: 'total', valor: this.dinero.transform(this.totalDesde()) + ' a ' + this.dinero.transform(this.totalHasta()) });
    } else if (this.totalDesde() !== null) {
      filtros.push({ etiqueta: 'total desde', valor: this.dinero.transform(this.totalDesde()) });
    } else if (this.totalHasta() !== null) {
      filtros.push({ etiqueta: 'total hasta', valor: this.dinero.transform(this.totalHasta()) });
    }
    if (this.metodoPagoId() !== null) filtros.push({ etiqueta: 'método de pago', valor: this.metodoPagoNombre() ?? '#' + this.metodoPagoId() });
    if (this.sucursalId() !== null) filtros.push({ etiqueta: 'sucursal', valor: this.sucursalNombre() ?? '#' + this.sucursalId() });
    return filtros;
  });
  protected readonly hayFiltros = computed(() => this.resumenFiltros().length > 0);
  protected readonly fichaOrden = computed(() =>
    this.ultimoEvento().sortField === null
      ? 'fecha:desc'
      : this.ultimoEvento().sortField + ':' + (this.ultimoEvento().sortOrder === -1 ? 'desc' : 'asc'),
  );
  protected readonly meta = computed<MetaListado>(() => {
    const rows = this.ultimoEvento().rows || 25;
    return {
      total: this.total(),
      page: Math.floor(this.ultimoEvento().first / rows) + 1,
      rows,
      filtros_aplicados: this.filtrosAplicadosBackend(),
      permisos: { ...this.permisos() },
    };
  });

  protected readonly ventaEnAnulacion = signal<Venta | null>(null);
  protected readonly motivoAnulacion = signal('');
  protected readonly anulando = signal(false);

  constructor() {
    this.leerUrl();
    this.busquedaSubject.pipe(debounceTime(300), takeUntilDestroyed()).subscribe((texto) => {
      this.busqueda.set(texto);
      this.cargar({ ...this.ultimoEvento(), first: 0 });
    });
    this.carga
      .pipe(switchMap((evento) => this.ventaService.listar({ ...evento, filtros: this.parametros() }, this.busqueda())))
      .subscribe({
        next: (respuesta) => {
          this.ventas.set(respuesta.data);
          this.total.set(respuesta.total);
          this.filtrosAplicadosBackend.set(respuesta.filtrosAplicados ?? {});
          this.permisos.set(respuesta.permisos);
          this.loading.set(false);
          this.primeraCarga.set(false);
        },
        error: () => {
          this.loading.set(false);
          this.primeraCarga.set(false);
          this.error.set(true);
        },
      });
    // ui-tabla no pide la primera pagina (nucleo-data-table la pedia con su lazyLoad inicial).
    // Correccion (UI19-H6c1a): la primera carga sigue siendo explicita aqui, ahora mediante el Subject `carga` y switchMap.
    this.cargar(this.ultimoEvento());
  }

  onBuscarInput(texto: string): void {
    this.busquedaSubject.next(texto);
  }

  onEstadoCambio(valor: string | null): void {
    this.estadoFiltro.set(valor ?? '');
    this.cargar({ ...this.ultimoEvento(), first: 0 });
  }

  onFechaCambio(rango: { desde: string | number | null; hasta: string | number | null }): void {
    this.fechaDesde.set(rango.desde === null || rango.desde === '' ? null : String(rango.desde));
    this.fechaHasta.set(rango.hasta === null || rango.hasta === '' ? null : String(rango.hasta));
    this.cargar({ ...this.ultimoEvento(), first: 0 });
  }

  onTotalCambio(rango: { desde: string | number | null; hasta: string | number | null }): void {
    this.totalDesde.set(rango.desde === null || rango.desde === '' ? null : Number(rango.desde));
    this.totalHasta.set(rango.hasta === null || rango.hasta === '' ? null : Number(rango.hasta));
    this.cargar({ ...this.ultimoEvento(), first: 0 });
  }

  onMetodoPagoCambio(valor: number | string | null): void {
    const id = valor === null || valor === '' ? null : Number(valor);
    this.metodoPagoId.set(id);
    if (id === null) {
      this.metodoPagoNombre.set(null);
    } else {
      this.buscadorMetodoPago.obtener(id).subscribe((metodo) => this.metodoPagoNombre.set(metodo.nombre));
    }
    this.cargar({ ...this.ultimoEvento(), first: 0 });
  }

  onSucursalSeleccionada(id: number | null): void {
    this.sucursalId.set(id);
    if (id === null) {
      this.sucursalNombre.set(null);
    } else {
      this.buscadorSucursal.obtener(id).subscribe((sucursal) => this.sucursalNombre.set(sucursal.nombre));
    }
    this.cargar({ ...this.ultimoEvento(), first: 0 });
  }

  onOrdenCambio(orden: { campo: string; direccion: 'asc' | 'desc' }): void {
    this.cargar({
      ...this.ultimoEvento(),
      first: 0,
      sortField: orden.campo,
      sortOrder: orden.direccion === 'desc' ? -1 : 1,
    });
  }

  onLazyLoad(evento: DataTableLazyEvent): void {
    this.cargar(evento);
  }

  onCambio(evento: CambioListado): void {
    this.onLazyLoad({
      first: (evento.page - 1) * evento.rows,
      rows: evento.rows,
      sortField: evento.sortField,
      sortOrder: evento.sortOrder === 'asc' ? 1 : evento.sortOrder === 'desc' ? -1 : null,
      filters: {},
    });
  }

  limpiarFiltros(): void {
    this.busqueda.set('');
    this.estadoFiltro.set('');
    this.fechaDesde.set(null);
    this.fechaHasta.set(null);
    this.totalDesde.set(null);
    this.totalHasta.set(null);
    this.metodoPagoId.set(null);
    this.metodoPagoNombre.set(null);
    this.sucursalId.set(null);
    this.sucursalNombre.set(null);
    this.ultimoEvento.set({ ...this.ultimoEvento(), first: 0, sortField: null, sortOrder: null });
    this.cargar(this.ultimoEvento());
  }

  reintentar(): void {
    this.cargar(this.ultimoEvento());
  }

  protected alAccion(venta: Venta, accion: AccionEmitida): void {
    if (accion.tipo === 'ver') {
      this.irADetalle(venta);
    } else if (accion.tipo === 'anular') {
      this.abrirAnulacion(venta);
    }
  }

  private cargar(evento: DataTableLazyEvent): void {
    this.ultimoEvento.set(evento);
    this.loading.set(true);
    this.error.set(false);
    this.escribirUrl();
    this.carga.next(evento);
  }

  protected etiquetaMetodosPago(venta: Venta): string {
    if (!venta.metodos_pago || venta.metodos_pago.length === 0) return '—';
    return venta.metodos_pago.map((p) => p.nombre ?? 'Método eliminado').join(' + ');
  }

  irADetalle(venta: Venta): void {
    this.router.navigate(['/tpv/ventas', venta.id]);
  }

  abrirAnulacion(venta: Venta): void {
    this.motivoAnulacion.set('');
    this.ventaEnAnulacion.set(venta);
  }

  cerrarAnulacion(): void {
    this.ventaEnAnulacion.set(null);
  }

  confirmarAnulacion(): void {
    const venta = this.ventaEnAnulacion();
    const motivo = this.motivoAnulacion().trim();
    if (!venta || !motivo) return;

    this.anulando.set(true);

    this.supervisor
      .ejecutar(
        this.intentoAnulacion,
        { accion: 'ventas.anular', recurso: venta.id, datos: { motivo }, descripcion: 'Anular la venta ' + (venta.folio ?? 'sin folio') },
        (llave, token) => this.ventaService.anular(venta.id, motivo, llave, token),
      )
      // Si el cajero cancela el dialogo del supervisor no hay respuesta: se libera el boton igual.
      .pipe(finalize(() => this.anulando.set(false)))
      .subscribe({
        next: () => {
          this.anulando.set(false);
          this.ventaEnAnulacion.set(null);
          this.toast.success('Venta anulada.');
          this.cargar(this.ultimoEvento());
        },
        error: (error: HttpErrorResponse) => {
          this.anulando.set(false);
          if (esErrorNegocio(error, 'anulacion_requiere_devolucion')) {
            this.ventaEnAnulacion.set(null);
            this.toast.error('La caja de esta venta ya está cerrada. Registra una devolución.');
            this.cargar(this.ultimoEvento());
            return;
          }
          if (esErrorNegocio(error, 'venta_ya_anulada')) {
            this.toast.error(mensajeError(error, 'No se pudo anular la venta.'));
            this.cargar(this.ultimoEvento());
            return;
          }
          this.toast.error('No se pudo anular la venta.');
        },
      });
  }

  private leerUrl(): void {
    const url = this.filtrosUrl.leer(CLAVES_URL);
    if (url['q'] !== undefined) this.busqueda.set(url['q']);
    if (url['filtro_estado'] !== undefined) this.estadoFiltro.set(url['filtro_estado']);
    if (url['filtro_fecha_desde'] !== undefined) this.fechaDesde.set(url['filtro_fecha_desde']);
    if (url['filtro_fecha_hasta'] !== undefined) this.fechaHasta.set(url['filtro_fecha_hasta']);
    if (url['filtro_total_min'] !== undefined) this.totalDesde.set(Number(url['filtro_total_min']));
    if (url['filtro_total_max'] !== undefined) this.totalHasta.set(Number(url['filtro_total_max']));
    if (url['filtro_metodo_pago_id'] !== undefined) {
      const id = Number(url['filtro_metodo_pago_id']);
      this.metodoPagoId.set(id);
      this.buscadorMetodoPago.obtener(id).subscribe((metodo) => this.metodoPagoNombre.set(metodo.nombre));
    }
    if (url['filtro_sucursal_id'] !== undefined) {
      const id = Number(url['filtro_sucursal_id']);
      this.sucursalId.set(id);
      this.buscadorSucursal.obtener(id).subscribe((sucursal) => this.sucursalNombre.set(sucursal.nombre));
    }
    if (url['sort_field'] !== undefined) {
      this.ultimoEvento.update((evento) => ({
        ...evento,
        sortField: url['sort_field'],
        sortOrder: url['sort_order'] === 'desc' ? -1 : 1,
      }));
    }
  }

  private parametros(): FiltrosVentas {
    return {
      filtro_estado: this.estadoFiltro(),
      ...(this.fechaDesde() === null ? {} : { filtro_fecha_desde: this.fechaDesde()! }),
      ...(this.fechaHasta() === null ? {} : { filtro_fecha_hasta: this.fechaHasta()! }),
      ...(this.totalDesde() === null ? {} : { filtro_total_min: this.totalDesde()! }),
      ...(this.totalHasta() === null ? {} : { filtro_total_max: this.totalHasta()! }),
      ...(this.metodoPagoId() === null ? {} : { filtro_metodo_pago_id: this.metodoPagoId()! }),
      ...(this.sucursalId() === null ? {} : { filtro_sucursal_id: this.sucursalId()! }),
    };
  }

  private escribirUrl(): void {
    this.filtrosUrl.escribir({
      q: this.busqueda().trim(),
      filtro_estado: this.estadoFiltro(),
      filtro_fecha_desde: this.fechaDesde(),
      filtro_fecha_hasta: this.fechaHasta(),
      filtro_total_min: this.totalDesde(),
      filtro_total_max: this.totalHasta(),
      filtro_metodo_pago_id: this.metodoPagoId(),
      filtro_sucursal_id: this.sucursalId(),
      sort_field: this.ultimoEvento().sortField,
      sort_order: this.ultimoEvento().sortField === null ? null : this.ultimoEvento().sortOrder === -1 ? 'desc' : 'asc',
    });
  }
}
