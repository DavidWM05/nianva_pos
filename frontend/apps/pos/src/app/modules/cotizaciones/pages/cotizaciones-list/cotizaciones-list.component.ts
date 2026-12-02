import { BotonCrearComponent } from '@nianva/ui-actions';
import {
  CambioListado,
  ColumnaListado,
  FiltroAplicado,
  FiltroBusquedaComponent,
  FiltroOrdenComponent,
  FiltroRangoComponent,
  FiltroSeleccionComponent,
  FilterBarComponent,
  FiltrosUrlService,
  MetaListado,
  OpcionFiltro,
  OpcionOrden,
  TablaComponent,
} from '@nianva/ui-data';
import { PageComponent, PageHeaderComponent } from '@nianva/ui-layout';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { DataTableLazyEvent } from '@nianva/ui-shared';
import { Subject, catchError, debounceTime, of, switchMap } from 'rxjs';

import { Cotizacion, CotizacionesPermisos, CotizacionService, FiltrosCotizaciones } from '@nianva/domain-cotizaciones';

type FilaListado = Cotizacion & { clienteTexto: string };

const PERMISOS_VACIOS: CotizacionesPermisos = { crear: false, editar: false, eliminar: false, precio_manual: false };

const ESTADOS: OpcionFiltro[] = [
  { label: 'Todos', value: '' },
  { label: 'Pendientes', value: 'pendiente' },
  { label: 'Convertidas', value: 'convertida' },
  { label: 'Vencidas', value: 'vencida' },
  { label: 'Anuladas', value: 'anulada' },
];

const VENCIDAS: OpcionFiltro[] = [
  { label: 'Todas', value: '' },
  { label: 'Solo vencidas', value: '1' },
];

const ORDENES: OpcionOrden[] = [
  { label: 'Más recientes', campo: 'created_at', direccion: 'desc' },
  { label: 'Más antiguas', campo: 'created_at', direccion: 'asc' },
  { label: 'Vencimiento próximo', campo: 'fecha_vencimiento', direccion: 'asc' },
];

const CLAVES_URL = [
  'q',
  'filtro_estado',
  'filtro_vencidas',
  'desde',
  'hasta',
  'sort_field',
  'sort_order',
] as const;

@Component({
  selector: 'nucleo-cotizaciones-list',
  standalone: true,
  imports: [
    FormsModule,
    BotonCrearComponent,
    FilterBarComponent,
    FiltroBusquedaComponent,
    FiltroOrdenComponent,
    FiltroRangoComponent,
    FiltroSeleccionComponent,
    TablaComponent,
    PageComponent,
    PageHeaderComponent,
  ],
  templateUrl: './cotizaciones-list.component.html',
  styleUrl: './cotizaciones-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CotizacionesListComponent {
  private readonly cotizacionService = inject(CotizacionService);
  private readonly router = inject(Router);
  private readonly filtrosUrl = inject(FiltrosUrlService);

  protected readonly estados = ESTADOS;
  protected readonly vencidasOpciones = VENCIDAS;
  protected readonly ordenes = ORDENES;

  protected readonly cotizaciones = signal<Cotizacion[]>([]);
  protected readonly total = signal(0);
  protected readonly loading = signal(false);
  protected readonly permisos = signal<CotizacionesPermisos>(PERMISOS_VACIOS);
  protected readonly busqueda = signal('');
  protected readonly estadoFiltro = signal('');
  protected readonly soloVencidas = signal(false);
  protected readonly fechaDesde = signal<string | null>(null);
  protected readonly fechaHasta = signal<string | null>(null);
  private readonly filtrosAplicadosBackend = signal<Record<string, unknown>>({});

  private readonly ultimoEvento = signal<DataTableLazyEvent>({ first: 0, rows: 25, sortField: null, sortOrder: null, filters: {} });
  private readonly busquedaSubject = new Subject<string>();
  private readonly carga = new Subject<DataTableLazyEvent>();

  constructor() {
    this.leerUrl();
    this.busquedaSubject.pipe(debounceTime(300), takeUntilDestroyed()).subscribe((texto) => {
      this.busqueda.set(texto);
      this.cargar({ ...this.ultimoEvento(), first: 0 });
    });
    this.carga
      .pipe(
        switchMap((evento) =>
          this.cotizacionService.listar({ ...evento, filtros: this.parametros() }, this.busqueda()).pipe(
            catchError(() => {
              this.loading.set(false);
              this.primeraCarga.set(false);
              this.error.set(true);
              return of(null);
            }),
          ),
        ),
      )
      .subscribe({
        next: (respuesta) => {
          if (respuesta === null) return;
          this.cotizaciones.set(respuesta.data);
          this.total.set(respuesta.total);
          this.filtrosAplicadosBackend.set(respuesta.filtrosAplicados ?? {});
          this.permisos.set(respuesta.permisos);
          this.loading.set(false);
          this.primeraCarga.set(false);
        },
        error: () => { this.loading.set(false); this.primeraCarga.set(false); this.error.set(true); },
      });
    this.cargar(this.ultimoEvento());
  }

  onBuscarInput(texto: string): void {
    this.busquedaSubject.next(texto);
  }

  onEstadoCambio(estado: string | null): void {
    this.estadoFiltro.set(estado ?? '');
    this.cargar({ ...this.ultimoEvento(), first: 0 });
  }

  onVencidasCambio(vencidas: boolean): void {
    this.soloVencidas.set(vencidas);
    this.cargar({ ...this.ultimoEvento(), first: 0 });
  }

  onVencidasSeleccion(valor: string | null): void {
    this.onVencidasCambio(valor === '1');
  }

  onFechaCambio(rango: { desde: string | number | null; hasta: string | number | null }): void {
    this.fechaDesde.set(rango.desde === null || rango.desde === '' ? null : String(rango.desde));
    this.fechaHasta.set(rango.hasta === null || rango.hasta === '' ? null : String(rango.hasta));
    this.cargar({ ...this.ultimoEvento(), first: 0 });
  }

  onOrdenCambio(orden: { campo: string; direccion: 'asc' | 'desc' }): void {
    this.cargar({ ...this.ultimoEvento(), first: 0, sortField: orden.campo, sortOrder: orden.direccion === 'desc' ? -1 : 1 });
  }

  onLazyLoad(evento: DataTableLazyEvent): void {
    this.cargar(evento);
  }

  irADetalle(cotizacion: Cotizacion): void {
    this.router.navigate(['/cotizaciones', cotizacion.id]);
  }

  reintentar(): void { this.cargar(this.ultimoEvento()); }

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
    this.soloVencidas.set(false);
    this.fechaDesde.set(null);
    this.fechaHasta.set(null);
    this.ultimoEvento.set({ ...this.ultimoEvento(), first: 0, sortField: null, sortOrder: null });
    this.cargar(this.ultimoEvento());
  }

  private cargar(evento: DataTableLazyEvent): void {
    this.ultimoEvento.set(evento);
    this.loading.set(true);
    this.error.set(false);
    this.escribirUrl();
    this.carga.next(evento);
  }

  protected readonly primeraCarga = signal(true);
  protected readonly error = signal(false);
  protected readonly estado = computed(() => this.primeraCarga() && this.loading() ? 'cargando' : this.error() ? 'error' : 'listo');
  protected readonly resumenFiltros = computed<FiltroAplicado[]>(() => {
    const filtros: FiltroAplicado[] = [];
    if (this.estadoFiltro() === 'pendiente') filtros.push({ etiqueta: 'Pendientes', valor: '' });
    if (this.estadoFiltro() === 'convertida') filtros.push({ etiqueta: 'Convertidas', valor: '' });
    if (this.estadoFiltro() === 'vencida') filtros.push({ etiqueta: 'Vencidas', valor: '' });
    if (this.estadoFiltro() === 'anulada') filtros.push({ etiqueta: 'Anuladas', valor: '' });
    if (this.busqueda().trim()) filtros.push({ etiqueta: 'búsqueda', valor: '«' + this.busqueda().trim() + '»' });
    if (this.soloVencidas()) filtros.push({ etiqueta: 'solo vencidas', valor: '' });
    if (this.fechaDesde() !== null) filtros.push({ etiqueta: 'creada desde', valor: this.fechaDesde()! });
    if (this.fechaHasta() !== null) filtros.push({ etiqueta: 'creada hasta', valor: this.fechaHasta()! });
    return filtros;
  });
  protected readonly hayFiltros = computed(() => this.resumenFiltros().length > 0);
  protected readonly fichaOrden = computed(() =>
    this.ultimoEvento().sortField === null
      ? 'created_at:desc'
      : this.ultimoEvento().sortField + ':' + (this.ultimoEvento().sortOrder === -1 ? 'desc' : 'asc'),
  );
  protected readonly meta = computed<MetaListado>(() => ({
    total: this.total(),
    page: Math.floor(this.ultimoEvento().first / (this.ultimoEvento().rows || 25)) + 1,
    rows: this.ultimoEvento().rows || 25,
    filtros_aplicados: this.filtrosAplicadosBackend(),
    permisos: { ...this.permisos() },
  }));
  protected readonly filas = computed<FilaListado[]>(() => this.cotizaciones().map(fila => ({ ...fila, clienteTexto: fila.cliente?.nombre ?? 'Sin cliente' })));
  protected readonly columnas: ColumnaListado<FilaListado>[] = [
    { tipo: 'principal', campo: 'numero_cotizacion', encabezado: 'Número' },
    { tipo: 'texto', campo: 'clienteTexto', encabezado: 'Cliente' },
    { tipo: 'dinero', campo: 'total', encabezado: 'Total' },
    { tipo: 'fecha', campo: 'created_at', encabezado: 'Creada', ordenable: true },
    { tipo: 'fecha', campo: 'fecha_vencimiento', encabezado: 'Vence' },
    { tipo: 'estado', campo: 'estado', encabezado: 'Estado', entidad: 'cotizacion' },
    { tipo: 'acciones', acciones: () => [{ tipo: 'ver' }] },
  ];

  private leerUrl(): void {
    const url = this.filtrosUrl.leer(CLAVES_URL);
    if (url['q'] !== undefined) this.busqueda.set(url['q']);
    if (url['filtro_estado'] !== undefined) this.estadoFiltro.set(url['filtro_estado']);
    if (url['filtro_vencidas'] === '1') this.soloVencidas.set(true);
    if (url['desde'] !== undefined) this.fechaDesde.set(url['desde']);
    if (url['hasta'] !== undefined) this.fechaHasta.set(url['hasta']);
    if (url['sort_field'] !== undefined) {
      this.ultimoEvento.update((evento) => ({ ...evento, sortField: url['sort_field'], sortOrder: url['sort_order'] === 'desc' ? -1 : 1 }));
    }
  }

  private parametros(): FiltrosCotizaciones {
    return {
      filtro_estado: this.estadoFiltro(),
      ...(this.soloVencidas() ? { filtro_vencidas: true } : {}),
      ...(this.fechaDesde() === null ? {} : { desde: this.fechaDesde()! }),
      ...(this.fechaHasta() === null ? {} : { hasta: this.fechaHasta()! }),
    };
  }

  private escribirUrl(): void {
    this.filtrosUrl.escribir({
      q: this.busqueda().trim(),
      filtro_estado: this.estadoFiltro(),
      filtro_vencidas: this.soloVencidas() ? '1' : null,
      desde: this.fechaDesde(),
      hasta: this.fechaHasta(),
      sort_field: this.ultimoEvento().sortField,
      sort_order: this.ultimoEvento().sortField === null ? null : this.ultimoEvento().sortOrder === -1 ? 'desc' : 'asc',
    });
  }
}
