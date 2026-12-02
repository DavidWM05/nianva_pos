import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AccionEmitida, BotonCrearComponent } from '@nianva/ui-actions';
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
import { ConfirmDialogService, ToastService } from '@nianva/ui-feedback';
import {
  EstadoPagina,
  PageComponent,
  PageHeaderComponent,
} from '@nianva/ui-layout';
import { DataTableLazyEvent } from '@nianva/ui-shared';
import { Subject, debounceTime, switchMap } from 'rxjs';

import { Cliente, ClienteService, ClientesPermisos, FiltrosClientes } from '@nianva/domain-crm';

type Fila = Cliente & { estadoTexto: string };

const PERMISOS_VACIOS: ClientesPermisos = {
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
  { label: 'Más recientes', campo: 'fecha_registro', direccion: 'desc' },
  { label: 'Más antiguos', campo: 'fecha_registro', direccion: 'asc' },
];

const CLAVES_URL = [
  'q',
  'filtro_activo',
  'filtro_fecha_registro_desde',
  'filtro_fecha_registro_hasta',
  'sort_field',
  'sort_order',
] as const;

/**
 * Primera pantalla de un modulo de negocio real -- vista de lista.
 *
 * Decision: el filtro es un campo de busqueda propio arriba de la tabla,
 * no el `filterType` de DataTableColumn -- ese campo existe en el tipo
 * pero el `#body`/`#header` de nucleo-data-table todavia no renderiza
 * ninguna fila de filtros para el (queda como deuda pre-existente del
 * componente compartido, no algo que haya que resolver para este modulo).
 * Extender esa parte de un componente que usaran los otros 8 modulos sin
 * poder verificarla en un navegador real era mas riesgo del que vale la
 * pena aqui; un input de busqueda que dispara el mismo mecanismo de
 * recarga server-side cumple el requisito igual.
 * Correccion (UI19-H6c1a): el campo propio de busqueda se sustituyo por ui-filter-bar y ui-filtro-busqueda (H6b).
 *
 * "Nuevo cliente" navega a /crm/clientes/nuevo (vista dedicada, ver
 * ClienteCrearComponent) -- ya no es un modal (ver el reporte del punto 1).
 *
 * Correccion UI-20: esa vista dedicada ahora es ClientesRegistroComponent;
 * la tarjeta de 390 muestra telefono, correo y estado con el genero del cliente.
 */
@Component({
  selector: 'nucleo-clientes-list',
  standalone: true,
  imports: [
    BotonCrearComponent,
    FiltroBusquedaComponent,
    FiltroOrdenComponent,
    FiltroRangoComponent,
    FiltroSeleccionComponent,
    FilterBarComponent,
    FormsModule,
    PageComponent,
    PageHeaderComponent,
    TablaComponent,
  ],
  templateUrl: './clientes-list.component.html',
  styleUrl: './clientes-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClientesListComponent {
  private readonly clienteService = inject(ClienteService);
  private readonly router = inject(Router);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly toast = inject(ToastService);
  private readonly filtrosUrl = inject(FiltrosUrlService);

  protected readonly columnas: ColumnaListado<Fila>[] = [
    {
      tipo: 'principal',
      campo: 'nombre',
      encabezado: 'Nombre',
      ordenable: true,
    },
    {
      tipo: 'texto',
      campo: 'documento_fiscal',
      encabezado: 'Documento fiscal',
    },
    { tipo: 'texto', campo: 'telefono', encabezado: 'Teléfono' },
    { tipo: 'texto', campo: 'correo', encabezado: 'Correo' },
    { tipo: 'texto', campo: 'estadoTexto', encabezado: 'Estado' },
    {
      tipo: 'acciones',
      acciones: (fila) => [
        ...(this.permisos().editar ? [{ tipo: 'editar' as const }] : []),
        ...(this.permisos().eliminar && !fila.es_sistema
          ? [{ tipo: 'estado' as const, activo: true }]
          : []),
      ],
    },
  ];

  protected readonly clientes = signal<Cliente[]>([]);
  protected readonly total = signal(0);
  protected readonly loading = signal(false);
  protected readonly permisos = signal<ClientesPermisos>(PERMISOS_VACIOS);
  protected readonly busqueda = signal('');
  protected readonly estados = ESTADOS;
  protected readonly ordenes = ORDENES;
  protected readonly activo = signal('1');
  protected readonly fechaDesde = signal<string | null>(null);
  protected readonly fechaHasta = signal<string | null>(null);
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
  protected readonly filas = computed<Fila[]>(() =>
    this.clientes().map((fila) => ({
      ...fila,
      estadoTexto: fila.activo ? 'Activo' : 'Inactivo',
    })),
  );
  protected readonly esInactiva = (fila: Fila): boolean => !fila.activo;
  protected readonly meta = computed<MetaListado>(() => ({
    total: this.total(),
    page: Math.floor(this.ultimoEvento().first / (this.ultimoEvento().rows || 25)) + 1,
    rows: this.ultimoEvento().rows || 25,
    filtros_aplicados: this.filtrosAplicadosBackend(),
    permisos: { ...this.permisos() },
  }));
  protected readonly estadoPagina = computed<EstadoPagina>(() =>
    this.primeraCarga() && this.loading() ? 'cargando' : this.error() ? 'error' : 'listo',
  );
  protected readonly resumenFiltros = computed<FiltroAplicado[]>(() => {
    const filtros: FiltroAplicado[] = [];
    if (this.activo() === '1') filtros.push({ etiqueta: 'Solo activos', valor: '' });
    if (this.activo() === '0') filtros.push({ etiqueta: 'Solo inactivos', valor: '' });
    if (this.busqueda().trim()) filtros.push({ etiqueta: 'búsqueda', valor: '«' + this.busqueda().trim() + '»' });
    if (this.fechaDesde() !== null) filtros.push({ etiqueta: 'registro desde', valor: this.fechaDesde()! });
    if (this.fechaHasta() !== null) filtros.push({ etiqueta: 'registro hasta', valor: this.fechaHasta()! });
    return filtros;
  });
  protected readonly hayFiltros = computed(() => this.resumenFiltros().length > 0);
  protected readonly fichaOrden = computed(() =>
    this.ultimoEvento().sortField === null
      ? 'nombre:asc'
      : this.ultimoEvento().sortField + ':' + (this.ultimoEvento().sortOrder === -1 ? 'desc' : 'asc'),
  );

  constructor() {
    this.leerUrl();
    this.busquedaSubject
      .pipe(debounceTime(300), takeUntilDestroyed())
      .subscribe((texto) => {
        this.busqueda.set(texto);
        this.cargar({ ...this.ultimoEvento(), first: 0 });
      });
    this.carga
      .pipe(switchMap((evento) => this.clienteService.listar({ ...evento, filtros: this.parametros() }, this.busqueda())))
      .subscribe({
        next: (respuesta) => {
          this.clientes.set(respuesta.data);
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

  protected cargar(evento: DataTableLazyEvent): void {
    this.ultimoEvento.set(evento);
    this.loading.set(true);
    this.error.set(false);
    this.escribirUrl();
    this.carga.next(evento);
  }

  onBuscarInput(texto: string): void {
    this.busquedaSubject.next(texto);
  }

  onEstadoCambio(valor: string | null): void {
    this.activo.set(valor ?? '');
    this.cargar({ ...this.ultimoEvento(), first: 0 });
  }

  onFechaRegistroCambio(rango: { desde: string | number | null; hasta: string | number | null }): void {
    this.fechaDesde.set(rango.desde === null || rango.desde === '' ? null : String(rango.desde));
    this.fechaHasta.set(rango.hasta === null || rango.hasta === '' ? null : String(rango.hasta));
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

  protected onCambio(cambio: CambioListado): void {
    this.onLazyLoad({
      first: (cambio.page - 1) * cambio.rows,
      rows: cambio.rows,
      sortField: cambio.sortField,
      sortOrder: cambio.sortOrder === 'desc' ? -1 : cambio.sortOrder === 'asc' ? 1 : null,
      filters: {},
    });
  }

  protected limpiarFiltros(): void {
    this.busqueda.set('');
    this.activo.set('1');
    this.fechaDesde.set(null);
    this.fechaHasta.set(null);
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

  irADetalle(cliente: Cliente): void {
    this.router.navigate(['/crm/clientes', cliente.id]);
  }

  async onDesactivar(cliente: Cliente): Promise<void> {
    const confirmado = await this.confirmDialog.confirm({
      message: `¿Desactivar a "${cliente.nombre}"? Ya no estará disponible para nuevas ventas.`,
      header: 'Desactivar cliente',
      severity: 'danger',
    });

    if (!confirmado) {
      return;
    }

    this.clienteService.desactivar(cliente.id).subscribe({
      next: () => {
        this.toast.success('Cliente desactivado.');
        this.cargar(this.ultimoEvento());
      },
      error: () => this.toast.error('No se pudo desactivar el cliente.'),
    });
  }

  private leerUrl(): void {
    const url = this.filtrosUrl.leer(CLAVES_URL);
    if (url['q'] !== undefined) this.busqueda.set(url['q']);
    if (url['filtro_activo'] !== undefined) this.activo.set(url['filtro_activo']);
    if (url['filtro_fecha_registro_desde'] !== undefined) this.fechaDesde.set(url['filtro_fecha_registro_desde']);
    if (url['filtro_fecha_registro_hasta'] !== undefined) this.fechaHasta.set(url['filtro_fecha_registro_hasta']);
    if (url['sort_field'] !== undefined) {
      this.ultimoEvento.update((evento) => ({
        ...evento,
        sortField: url['sort_field'],
        sortOrder: url['sort_order'] === 'desc' ? -1 : 1,
      }));
    }
  }

  private parametros(): FiltrosClientes {
    return {
      filtro_activo: this.activo(),
      ...(this.fechaDesde() === null ? {} : { filtro_fecha_registro_desde: this.fechaDesde()! }),
      ...(this.fechaHasta() === null ? {} : { filtro_fecha_registro_hasta: this.fechaHasta()! }),
    };
  }

  private escribirUrl(): void {
    this.filtrosUrl.escribir({
      q: this.busqueda().trim(),
      filtro_activo: this.activo(),
      filtro_fecha_registro_desde: this.fechaDesde(),
      filtro_fecha_registro_hasta: this.fechaHasta(),
      sort_field: this.ultimoEvento().sortField,
      sort_order:
        this.ultimoEvento().sortField === null
          ? null
          : this.ultimoEvento().sortOrder === -1
            ? 'desc'
            : 'asc',
    });
  }
}
