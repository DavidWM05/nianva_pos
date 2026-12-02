import { etiquetaMetodoPago } from '../../etiqueta-metodo-pago';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButton } from '@angular/material/button';
import { Router, RouterLink } from '@angular/router';
import {
  ColumnaListado,
  FiltroAplicado,
  FiltroBusquedaComponent,
  FiltroSeleccionComponent,
  FilterBarComponent,
  FiltrosUrlService,
  MetaListado,
  OpcionFiltro,
  TablaComponent,
} from '@nianva/ui-data';
import { EstadoPagina, PageComponent, PageHeaderComponent } from '@nianva/ui-layout';
import { ConfirmDialogService, DataTableLazyEvent, ToastService } from '@nianva/ui-shared';
import { Subject, catchError, debounceTime, of, switchMap } from 'rxjs';

import {
  FiltrosMetodosPago,
  MetodoPagoAdmin,
  MetodoPagoAdminService,
  MetodosPagoPermisos,
} from '@nianva/domain-administracion';

const PERMISOS_VACIOS: MetodosPagoPermisos = { crear: false, editar: false, eliminar: false };

const ESTADOS: OpcionFiltro[] = [
  { label: 'Solo activos', value: '1' },
  { label: 'Solo inactivos', value: '0' },
  { label: 'Todos', value: '' },
];

const TIPOS: OpcionFiltro[] = [
  { label: 'Todos', value: '' },
  { label: 'Efectivo', value: 'efectivo' },
  { label: 'Tarjeta', value: 'tarjeta' },
  { label: 'Transferencia', value: 'transferencia' },
  { label: 'Digital', value: 'digital' },
  { label: 'Otro', value: 'otro' },
];

const CLAVES_URL = [
  'q',
  'filtro_activo',
  'filtro_tipo',
  'sort_field',
  'sort_order',
] as const;

interface FilaMetodoPago extends MetodoPagoAdmin {
  tipoTexto: string;
  financieroTexto: string;
  estadoTexto: string;
  origenTexto: string;
}

/**
 * "Nuevo método de pago"/"Editar" navegan a /metodos-pago/nuevo /
 * /metodos-pago/:id (vistas dedicadas) -- mismo criterio de Fase B/C,
 * nunca un modal. "Editar" en una fila global (es_global) SI navega al
 * detalle -- ahi se ve el mismo formulario deshabilitado (visualizar),
 * igual que "Publico General" en ClientesListComponent. Solo
 * "Desactivar" se oculta para filas globales: es la unica accion que de
 * verdad rompe el catalogo compartido por todos los tenants.
 */
@Component({
  selector: 'nucleo-metodos-pago-list',
  standalone: true,
  imports: [
    FiltroBusquedaComponent,
    FiltroSeleccionComponent,
    FilterBarComponent,
    MatButton,
    PageComponent,
    PageHeaderComponent,
    RouterLink,
    TablaComponent,
  ],
  templateUrl: './metodos-pago-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MetodosPagoListComponent {
  private readonly metodoPagoService = inject(MetodoPagoAdminService);
  private readonly router = inject(Router);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly toast = inject(ToastService);
  private readonly filtrosUrl = inject(FiltrosUrlService);

  protected readonly columnas: ColumnaListado<FilaMetodoPago>[] = [
    { tipo: 'principal', campo: 'nombre', encabezado: 'Nombre', ordenable: true },
    { tipo: 'texto', campo: 'tipoTexto', encabezado: 'Tipo', ordenable: true },
    { tipo: 'texto', campo: 'financieroTexto', encabezado: 'En corte financiero' },
    { tipo: 'texto', campo: 'estadoTexto', encabezado: 'Estado' },
    { tipo: 'texto', campo: 'origenTexto', encabezado: 'Origen' },
    {
      tipo: 'acciones',
      acciones: (fila) => [
        ...(this.permisos().editar ? [{ tipo: 'editar' as const }] : []),
        ...(this.permisos().eliminar && fila.activo && !fila.es_global ? [{ tipo: 'estado' as const, activo: true }] : []),
      ],
    },
  ];

  protected readonly metodosPago = signal<MetodoPagoAdmin[]>([]);
  protected readonly total = signal(0);
  protected readonly loading = signal(false);
  protected readonly error = signal(false);
  protected readonly primeraCarga = signal(true);
  protected readonly permisos = signal<MetodosPagoPermisos>(PERMISOS_VACIOS);
  protected readonly busqueda = signal('');
  protected readonly estados = ESTADOS;
  protected readonly tipos = TIPOS;
  protected readonly activo = signal('1');
  protected readonly tipoFiltro = signal('');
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

  protected readonly filas = computed<FilaMetodoPago[]>(() =>
    this.metodosPago().map((metodoPago) => ({
      ...metodoPago,
      tipoTexto: etiquetaMetodoPago(metodoPago.tipo),
      financieroTexto: metodoPago.incluir_en_financiero ? 'Sí' : 'No',
      estadoTexto: metodoPago.activo ? 'Activo' : 'Inactivo',
      origenTexto: metodoPago.es_global ? 'Global' : 'Propio',
    })),
  );
  protected readonly resumenFiltros = computed<FiltroAplicado[]>(() => {
    const filtros: FiltroAplicado[] = [];
    if (this.activo() === '1') filtros.push({ etiqueta: 'Solo activos', valor: '' });
    if (this.activo() === '0') filtros.push({ etiqueta: 'Solo inactivos', valor: '' });
    if (this.tipoFiltro() !== '') {
      const tipo = TIPOS.find((opcion) => opcion.value === this.tipoFiltro());
      filtros.push({ etiqueta: 'tipo', valor: tipo?.label ?? this.tipoFiltro() });
    }
    if (this.busqueda().trim()) filtros.push({ etiqueta: 'búsqueda', valor: '«' + this.busqueda().trim() + '»' });
    return filtros;
  });
  protected readonly meta = computed<MetaListado>(() => ({
    total: this.total(),
    page: Math.floor(this.ultimoEvento().first / (this.ultimoEvento().rows || 25)) + 1,
    rows: this.ultimoEvento().rows || 25,
    filtros_aplicados: this.filtrosAplicadosBackend(),
    permisos: { ...this.permisos() },
  }));
  protected readonly hayFiltros = computed(() => this.resumenFiltros().length > 0);
  protected readonly estadoPagina = computed<EstadoPagina>(() =>
    this.primeraCarga() ? 'cargando' : this.error() ? 'error' : 'listo',
  );

  constructor() {
    this.leerUrl();
    this.busquedaSubject.pipe(debounceTime(300), takeUntilDestroyed()).subscribe((texto) => {
      this.busqueda.set(texto);
      this.cargar({ ...this.ultimoEvento(), first: 0 });
    });
    this.carga
      .pipe(
        switchMap((evento) =>
          this.metodoPagoService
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
          this.metodosPago.set(respuesta.data);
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

  protected onCambio(cambio: { page: number; rows: number; sortField: string | null; sortOrder: 'asc' | 'desc' | null }): void {
    this.cargar({
      first: (cambio.page - 1) * cambio.rows,
      rows: cambio.rows,
      sortField: cambio.sortField,
      sortOrder: cambio.sortOrder === 'desc' ? -1 : cambio.sortOrder === 'asc' ? 1 : null,
      filters: {},
    });
  }

  protected limpiarFiltros(): void {
    this.busqueda.set('');
    this.busquedaSubject.next('');
    this.activo.set('1');
    this.tipoFiltro.set('');
    this.ultimoEvento.set({ ...this.ultimoEvento(), first: 0, sortField: null, sortOrder: null });
    this.cargar(this.ultimoEvento());
  }

  protected onAccion(metodoPago: FilaMetodoPago, accion: { tipo: string }): void {
    if (accion.tipo === 'editar') this.router.navigate(['/metodos-pago', metodoPago.id], { queryParams: { editar: '1' } });
    if (accion.tipo === 'estado') void this.onDesactivar(metodoPago);
  }

  private cargar(evento: DataTableLazyEvent): void {
    this.ultimoEvento.set(evento);
    this.loading.set(true);
    this.error.set(false);
    this.escribirUrl();
    this.carga.next(evento);
  }

  private parametros(): FiltrosMetodosPago {
    return {
      filtro_activo: this.activo(),
      filtro_tipo: this.tipoFiltro(),
    };
  }

  private leerUrl(): void {
    const url = this.filtrosUrl.leer(CLAVES_URL);
    if (url['q'] !== undefined) this.busqueda.set(url['q']);
    if (url['filtro_activo'] !== undefined) this.activo.set(url['filtro_activo']);
    if (url['filtro_tipo'] !== undefined) this.tipoFiltro.set(url['filtro_tipo']);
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
      sort_field: this.ultimoEvento().sortField,
      sort_order:
        this.ultimoEvento().sortField === null
          ? null
          : this.ultimoEvento().sortOrder === -1
            ? 'desc'
            : 'asc',
    });
  }

  async onDesactivar(metodoPago: MetodoPagoAdmin): Promise<void> {
    const confirmado = await this.confirmDialog.confirm({
      message: `¿Desactivar el método de pago "${metodoPago.nombre}"?`,
      header: 'Desactivar método de pago',
      severity: 'danger',
    });

    if (!confirmado) return;

    this.metodoPagoService.desactivar(metodoPago.id).subscribe({
      next: () => {
        this.toast.success('Método de pago desactivado.');
        this.cargar(this.ultimoEvento());
      },
      error: () => this.toast.error('No se pudo desactivar el método de pago.'),
    });
  }
}
