import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { AccionEmitida, BotonCrearComponent } from '@nianva/ui-actions';
import {
  CambioListado,
  ColumnaListado,
  FiltroAplicado,
  FiltroBusquedaComponent,
  FiltroOrdenComponent,
  FiltroSeleccionComponent,
  FilterBarComponent,
  FiltrosUrlService,
  MetaListado,
  OpcionFiltro,
  OpcionOrden,
  TablaComponent,
} from '@nianva/ui-data';
import { ConfirmDialogService, ToastService } from '@nianva/ui-feedback';
import { DineroPipe, FechaPipe, PorcentajePipe } from '@nianva/ui-format';
import {
  EstadoPagina,
  PageComponent,
  SectionComponent,
} from '@nianva/ui-layout';
import { DataTableLazyEvent } from '@nianva/ui-shared';
import { Subject, catchError, debounceTime, of, switchMap } from 'rxjs';

import { Cupon, CuponesPermisos, CuponService, FiltrosCupones } from '@nianva/domain-precios';

interface Fila extends Cupon {
  tipoTexto: string;
  estadoTexto: string;
  valorTexto: string;
  vigenciaTexto: string;
}

const PERMISOS_VACIOS: CuponesPermisos = {
  crear: false,
  editar: false,
  eliminar: false,
};

const ESTADOS: OpcionFiltro[] = [
  { label: 'Solo activos', value: '1' },
  { label: 'Solo inactivos', value: '0' },
  { label: 'Todos', value: '' },
];

const TIPOS: OpcionFiltro[] = [
  { label: 'Todos', value: '' },
  { label: 'Porcentaje', value: 'porcentaje' },
  { label: 'Monto fijo', value: 'monto_fijo' },
];

const VIGENCIAS: OpcionFiltro[] = [
  { label: 'Todas', value: '' },
  { label: 'Vigentes hoy', value: 'vigentes' },
  { label: 'Vencidos', value: 'vencidos' },
  { label: 'Futuros', value: 'futuros' },
];

const ORDENES: OpcionOrden[] = [
  { label: 'Nombre A–Z', campo: 'nombre', direccion: 'asc' },
  { label: 'Nombre Z–A', campo: 'nombre', direccion: 'desc' },
  { label: 'Más recientes', campo: 'created_at', direccion: 'desc' },
  { label: 'Más antiguos', campo: 'created_at', direccion: 'asc' },
];

const CLAVES_URL = [
  'q',
  'filtro_activo',
  'filtro_tipo',
  'filtro_vigencia',
  'sort_field',
  'sort_order',
] as const;

/**
 * "Nuevo cupón"/"Editar" navegan a /precios/cupones/nuevo /
 * /precios/cupones/:id (vistas dedicadas, ver CuponCrearComponent /
 * CuponDetalleComponent) -- ya no son modales (mismo criterio que
 * ReglasPrecioListComponent, ver el reporte del punto 1).
 */
@Component({
  selector: 'nucleo-cupones-list',
  standalone: true,
  imports: [
    BotonCrearComponent,
    FiltroBusquedaComponent,
    FiltroOrdenComponent,
    FiltroSeleccionComponent,
    FilterBarComponent,
    PageComponent,
    SectionComponent,
    TablaComponent,
  ],
  providers: [DineroPipe, FechaPipe, PorcentajePipe],
  templateUrl: './cupones-list.component.html',
  styleUrl: './cupones-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CuponesListComponent {
  private readonly cuponService = inject(CuponService);
  private readonly router = inject(Router);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly toast = inject(ToastService);
  private readonly filtrosUrl = inject(FiltrosUrlService);

  protected readonly columnas: ColumnaListado<Fila>[] = [
    {
      tipo: 'principal',
      campo: 'codigo',
      encabezado: 'Código',
      ordenable: true,
    },
    { tipo: 'texto', campo: 'nombre', encabezado: 'Nombre', ordenable: true },
    { tipo: 'texto', campo: 'tipoTexto', encabezado: 'Tipo' },
    { tipo: 'texto', campo: 'valorTexto', encabezado: 'Valor' },
    { tipo: 'texto', campo: 'vigenciaTexto', encabezado: 'Vigencia' },
    { tipo: 'texto', campo: 'estadoTexto', encabezado: 'Estado' },
    {
      tipo: 'acciones',
      acciones: () => [
        ...(this.permisos().editar ? [{ tipo: 'editar' as const }] : []),
        ...(this.permisos().eliminar
          ? [{ tipo: 'estado' as const, activo: true }]
          : []),
      ],
    },
  ];

  protected readonly cupones = signal<Cupon[]>([]);
  protected readonly total = signal(0);
  protected readonly loading = signal(false);
  protected readonly permisos = signal<CuponesPermisos>(PERMISOS_VACIOS);
  protected readonly busqueda = signal('');
  protected readonly estados = ESTADOS;
  protected readonly tipos = TIPOS;
  protected readonly vigencias = VIGENCIAS;
  protected readonly ordenes = ORDENES;
  protected readonly activo = signal('1');
  protected readonly tipoFiltro = signal('');
  protected readonly vigenciaFiltro = signal('');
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

  private readonly dinero = inject(DineroPipe);
  private readonly porcentaje = inject(PorcentajePipe);
  private readonly fecha = inject(FechaPipe);
  protected readonly error = signal(false);
  protected readonly primeraCarga = signal(true);
  protected readonly filas = computed<Fila[]>(() =>
    this.cupones().map((fila) => ({
      ...fila,
      estadoTexto: fila.activo ? 'Activo' : 'Inactivo',
      tipoTexto: fila.tipo === 'porcentaje' ? 'Porcentaje' : 'Monto fijo',
      valorTexto:
        fila.tipo === 'porcentaje'
          ? this.porcentaje.transform(fila.porcentaje)
          : this.dinero.transform(fila.monto),
      vigenciaTexto: this.vigencia(fila.fecha_inicio, fila.fecha_fin),
    })),
  );
  protected readonly esInactiva = (fila: Fila): boolean => !fila.activo;
  protected readonly resumenFiltros = computed<FiltroAplicado[]>(() => {
    const filtros: FiltroAplicado[] = [];
    if (this.activo() === '1') filtros.push({ etiqueta: 'Solo activos', valor: '' });
    if (this.activo() === '0') filtros.push({ etiqueta: 'Solo inactivos', valor: '' });
    if (this.tipoFiltro() !== '') {
      const tipo = TIPOS.find((opcion) => opcion.value === this.tipoFiltro());
      filtros.push({ etiqueta: 'tipo', valor: tipo?.label ?? this.tipoFiltro() });
    }
    if (this.vigenciaFiltro() !== '') {
      const vigencia = VIGENCIAS.find((opcion) => opcion.value === this.vigenciaFiltro());
      filtros.push({ etiqueta: 'vigencia', valor: vigencia?.label ?? this.vigenciaFiltro() });
    }
    if (this.busqueda().trim()) filtros.push({ etiqueta: 'búsqueda', valor: '«' + this.busqueda().trim() + '»' });
    return filtros;
  });
  protected readonly hayFiltros = computed(() => this.resumenFiltros().length > 0);
  protected readonly fichaOrden = computed(() =>
    this.ultimoEvento().sortField === null
      ? 'nombre:asc'
      : this.ultimoEvento().sortField + ':' + (this.ultimoEvento().sortOrder === -1 ? 'desc' : 'asc'),
  );
  protected readonly meta = computed<MetaListado>(() => ({
    total: this.total(),
    page: Math.floor(this.ultimoEvento().first / (this.ultimoEvento().rows || 25)) + 1,
    rows: this.ultimoEvento().rows || 25,
    filtros_aplicados: this.filtrosAplicadosBackend(),
    permisos: { ...this.permisos() },
  }));
  protected readonly estadoPagina = computed<EstadoPagina>(() =>
    this.primeraCarga() ? 'cargando' : this.error() ? 'error' : 'listo',
  );

  protected vigencia(inicio: string | null, fin: string | null): string {
    return inicio || fin
      ? (inicio ? this.fecha.transform(inicio) : '…') +
          ' – ' +
          (fin ? this.fecha.transform(fin) : '…')
      : 'Indefinida';
  }

  protected onCambio(cambio: CambioListado): void {
    this.onLazyLoad({
      first: (cambio.page - 1) * cambio.rows,
      rows: cambio.rows,
      sortField: cambio.sortField,
      sortOrder:
        cambio.sortOrder === 'desc'
          ? -1
          : cambio.sortOrder === 'asc'
            ? 1
            : null,
      filters: {},
    });
  }
  protected limpiarFiltros(): void {
    this.busqueda.set('');
    this.busquedaSubject.next('');
    this.activo.set('1');
    this.tipoFiltro.set('');
    this.vigenciaFiltro.set('');
    this.ultimoEvento.set({ ...this.ultimoEvento(), first: 0, sortField: null, sortOrder: null });
    this.cargar(this.ultimoEvento());
  }
  protected reintentar(): void {
    this.cargar(this.ultimoEvento());
  }
  protected onAccion(fila: Fila, accion: AccionEmitida): void {
    if (accion.tipo === 'editar') this.irADetalle(fila);
    if (accion.tipo === 'estado') void this.onDesactivar(fila);
  }

  constructor() {
    this.leerUrl();
    this.busquedaSubject
      .pipe(debounceTime(300), takeUntilDestroyed())
      .subscribe((texto) => {
        this.busqueda.set(texto);
        this.cargar({ ...this.ultimoEvento(), first: 0 });
      });
    this.carga
      .pipe(
        switchMap((evento) =>
          this.cuponService
            .listar({ ...evento, filtros: this.parametros() }, this.busqueda())
            .pipe(
              catchError(() => {
                this.loading.set(false);
                this.error.set(true);
                this.primeraCarga.set(false);
                return of(null);
              }),
            ),
        ),
      )
      .subscribe({
        next: (respuesta) => {
          if (respuesta === null) return;
          this.cupones.set(respuesta.data);
          this.total.set(respuesta.total);
          this.filtrosAplicadosBackend.set(respuesta.filtrosAplicados ?? {});
          this.permisos.set(respuesta.permisos);
          this.loading.set(false);
          this.primeraCarga.set(false);
        },
        error: () => {
          this.loading.set(false);
          this.error.set(true);
          this.primeraCarga.set(false);
        },
      });
    this.cargar(this.ultimoEvento());
  }

  onBuscarInput(texto: string): void {
    this.busquedaSubject.next(texto);
  }

  protected onEstadoCambio(valor: string | null): void {
    this.activo.set(valor ?? '');
    this.cargar({ ...this.ultimoEvento(), first: 0 });
  }

  protected onTipoCambio(valor: string | null): void {
    this.tipoFiltro.set(valor ?? '');
    this.cargar({ ...this.ultimoEvento(), first: 0 });
  }

  protected onVigenciaCambio(valor: string | null): void {
    this.vigenciaFiltro.set(valor ?? '');
    this.cargar({ ...this.ultimoEvento(), first: 0 });
  }

  protected onOrdenCambio(orden: { campo: string; direccion: 'asc' | 'desc' }): void {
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

  private cargar(evento: DataTableLazyEvent): void {
    this.ultimoEvento.set(evento);
    this.loading.set(true);
    this.error.set(false);
    this.escribirUrl();
    this.carga.next(evento);
  }

  private parametros(): FiltrosCupones {
    return {
      filtro_activo: this.activo(),
      filtro_tipo: this.tipoFiltro(),
      filtro_vigencia: this.vigenciaFiltro(),
    };
  }

  private leerUrl(): void {
    const url = this.filtrosUrl.leer(CLAVES_URL);
    if (url['q'] !== undefined) this.busqueda.set(url['q']);
    if (url['filtro_activo'] !== undefined) this.activo.set(url['filtro_activo']);
    if (url['filtro_tipo'] !== undefined) this.tipoFiltro.set(url['filtro_tipo']);
    if (url['filtro_vigencia'] !== undefined) this.vigenciaFiltro.set(url['filtro_vigencia']);
    if (url['sort_field'] !== undefined) {
      this.ultimoEvento.update((evento) => ({
        ...evento,
        sortField: url['sort_field'],
        sortOrder: url['sort_order'] === 'desc' ? -1 : 1,
      }));
    }
  }

  private escribirUrl(): void {
    this.filtrosUrl.escribir({
      q: this.busqueda().trim(),
      filtro_activo: this.activo(),
      filtro_tipo: this.tipoFiltro(),
      filtro_vigencia: this.vigenciaFiltro(),
      sort_field: this.ultimoEvento().sortField,
      sort_order:
        this.ultimoEvento().sortField === null
          ? null
          : this.ultimoEvento().sortOrder === -1
            ? 'desc'
            : 'asc',
    });
  }

  irADetalle(cupon: Cupon): void {
    this.router.navigate(['/precios/cupones', cupon.id]);
  }

  async onDesactivar(cupon: Cupon): Promise<void> {
    const confirmado = await this.confirmDialog.confirm({
      message: `¿Desactivar el cupón "${cupon.codigo}"?`,
      header: 'Desactivar cupón',
      severity: 'danger',
    });

    if (confirmado) {
      this.cuponService.desactivar(cupon.id).subscribe({
        next: () => {
          this.toast.success('Cupón desactivado.');
          this.cargar(this.ultimoEvento());
        },
        error: () => this.toast.error('No se pudo desactivar el cupón.'),
      });
    }
  }
}
