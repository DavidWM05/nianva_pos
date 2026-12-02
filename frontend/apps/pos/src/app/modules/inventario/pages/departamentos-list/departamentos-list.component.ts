import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import {
  BotonCrearComponent,
  AccionEmitida,
  AccionFila,
} from '@nianva/ui-actions';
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
import { PageComponent, PageHeaderComponent } from '@nianva/ui-layout';
import {
  ConfirmDialogService,
  DataTableLazyEvent,
  ToastService,
} from '@nianva/ui-shared';
import { Subject, catchError, debounceTime, of, switchMap } from 'rxjs';
import {
  Departamento,
  DepartamentoService,
  DepartamentosPermisos,
  FiltrosDepartamentos,
} from '@nianva/domain-inventario';

const PERMISOS_VACIOS: DepartamentosPermisos = {
  crear: false,
  editar: false,
  eliminar: false,
};

const ESTADOS: OpcionFiltro[] = [
  { label: 'Solo activos', value: '1' },
  { label: 'Solo inactivos', value: '0' },
  { label: 'Todos', value: '' },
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
  'sort_field',
  'sort_order',
] as const;

type FilaDepartamento = Departamento & { estadoTexto: string };

/**
 * "Nuevo departamento"/"Editar" navegan a /inventario/departamentos/nuevo /
 * /inventario/departamentos/:id (vistas dedicadas, ver
 * DepartamentoCrearComponent / DepartamentoDetalleComponent) -- mismo
 * criterio de Fase B, nunca un modal.
 * UI19-H7c: las dos rutas comparten el componente de registro.
 */
@Component({
  selector: 'nucleo-departamentos-list',
  standalone: true,
  imports: [
    BotonCrearComponent,
    FiltroBusquedaComponent,
    FiltroOrdenComponent,
    FiltroSeleccionComponent,
    FilterBarComponent,
    PageComponent,
    PageHeaderComponent,
    TablaComponent,
  ],
  templateUrl: './departamentos-list.component.html',
  styleUrl: './departamentos-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DepartamentosListComponent {
  private readonly departamentoService = inject(DepartamentoService);
  private readonly router = inject(Router);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly toast = inject(ToastService);
  private readonly filtrosUrl = inject(FiltrosUrlService);
  protected readonly departamentos = signal<FilaDepartamento[]>([]);
  protected readonly total = signal(0);
  protected readonly loading = signal(false);
  protected readonly permisos = signal<DepartamentosPermisos>(PERMISOS_VACIOS);
  protected readonly busqueda = signal('');
  protected readonly estados = ESTADOS;
  protected readonly ordenes = ORDENES;
  protected readonly activo = signal('1');
  protected readonly primeraCarga = signal(true);
  protected readonly error = signal(false);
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
  protected readonly estado = computed(() =>
    this.primeraCarga() && this.loading()
      ? 'cargando'
      : this.error()
        ? 'error'
        : 'listo',
  );
  protected readonly resumenFiltros = computed<FiltroAplicado[]>(() => {
    const filtros: FiltroAplicado[] = [];
    if (this.activo() === '1') filtros.push({ etiqueta: 'Solo activos', valor: '' });
    if (this.activo() === '0') filtros.push({ etiqueta: 'Solo inactivos', valor: '' });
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
    page:
      Math.floor(this.ultimoEvento().first / (this.ultimoEvento().rows || 25)) +
      1,
    rows: this.ultimoEvento().rows || 25,
    filtros_aplicados: this.filtrosAplicadosBackend(),
    permisos: { ...this.permisos() },
  }));
  protected readonly filaInactiva = (fila: Departamento) => !fila.activo;
  protected readonly columnas: ColumnaListado<FilaDepartamento>[] = [
    {
      tipo: 'principal',
      campo: 'nombre',
      encabezado: 'Nombre',
      ordenable: true,
    },
    { tipo: 'texto', campo: 'descripcion', encabezado: 'Descripción' },
    { tipo: 'texto', campo: 'estadoTexto', encabezado: 'Estado' },
    {
      tipo: 'acciones',
      acciones: () => {
        const acciones: AccionFila[] = [];
        if (this.permisos().editar) acciones.push({ tipo: 'editar' });
        if (this.permisos().eliminar)
          acciones.push({ tipo: 'estado', activo: true });
        return acciones;
      },
    },
  ];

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
          this.departamentoService
            .listar({ ...evento, filtros: this.parametros() }, this.busqueda())
            .pipe(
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
          this.departamentos.set(respuesta.data.map((fila) => ({
            ...fila,
            estadoTexto: fila.activo ? 'Activo' : 'Inactivo',
          })));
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
    this.cargar(this.ultimoEvento());
  }

  onBuscarInput(texto: string): void {
    this.busquedaSubject.next(texto);
  }

  onEstadoCambio(valor: string | null): void {
    this.activo.set(valor ?? '');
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
      sortOrder:
        evento.sortOrder === 'asc'
          ? 1
          : evento.sortOrder === 'desc'
            ? -1
            : null,
      filters: {},
    });
  }

  limpiarFiltros(): void {
    this.busqueda.set('');
    this.busquedaSubject.next('');
    this.activo.set('1');
    this.ultimoEvento.set({ ...this.ultimoEvento(), first: 0, sortField: null, sortOrder: null });
    this.cargar(this.ultimoEvento());
  }

  reintentar(): void {
    this.cargar(this.ultimoEvento());
  }

  private cargar(evento: DataTableLazyEvent): void {
    this.ultimoEvento.set(evento);
    this.loading.set(true);
    this.error.set(false);
    this.escribirUrl();
    this.carga.next(evento);
  }

  private parametros(): FiltrosDepartamentos {
    return { filtro_activo: this.activo() };
  }

  private leerUrl(): void {
    const url = this.filtrosUrl.leer(CLAVES_URL);
    if (url['q'] !== undefined) this.busqueda.set(url['q']);
    if (url['filtro_activo'] !== undefined) this.activo.set(url['filtro_activo']);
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
      sort_field: this.ultimoEvento().sortField,
      sort_order:
        this.ultimoEvento().sortField === null
          ? null
          : this.ultimoEvento().sortOrder === -1
            ? 'desc'
            : 'asc',
    });
  }

  onAccion(fila: Departamento, accion: AccionEmitida): void {
    if (accion.tipo === 'editar') void this.router.navigate(['/inventario/departamentos', fila.id], { queryParams: { editar: '1' } });
    if (accion.tipo === 'estado') void this.onDesactivar(fila);
  }

  async onDesactivar(departamento: Departamento): Promise<void> {
    const confirmado = await this.confirmDialog.confirm({
      message: '¿Desactivar el departamento "' + departamento.nombre + '"?',
      header: 'Desactivar departamento',
      severity: 'danger',
    });
    if (!confirmado) return;
    this.departamentoService.desactivar(departamento.id).subscribe({
      next: () => {
        this.toast.success('Departamento desactivado.');
        this.cargar(this.ultimoEvento());
      },
      error: () => this.toast.error('No se pudo desactivar el departamento.'),
    });
  }
}
