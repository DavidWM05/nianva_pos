import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { limitesDe } from '@nianva/api-contrato';
import { BotonCrearComponent } from '@nianva/ui-actions';
import { EstadoPagina, PageComponent, PageHeaderComponent } from '@nianva/ui-layout';
import { ToastService } from '@nianva/ui-feedback';
import { CampoComponent, SelectFiltroComponent } from '@nianva/ui-forms';
import { BtnEnviarComponent } from '@nianva/ui-forms';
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
import { ConfirmDialogService, DataTableLazyEvent, mensajeError } from '@nianva/ui-shared';
import { ModalComponent } from '@nianva/ui-overlays';
import { Subject, catchError, debounceTime, of, switchMap } from 'rxjs';

import {
  FiltrosUnidadesMedida,
  TipoUnidadMedida,
  UnidadMedida,
  UnidadMedidaFormPayload,
  UnidadMedidaService,
  UnidadesMedidaPagina,
} from '@nianva/domain-unidades-medida';

const TIPOS: { label: string; value: TipoUnidadMedida }[] = [
  { label: 'Entero (sin decimales)', value: 'entero' },
  { label: 'Fraccionario (acepta decimales)', value: 'fraccionario' },
];

const ESTADOS: OpcionFiltro[] = [
  { label: 'Solo activas', value: '1' },
  { label: 'Solo inactivas', value: '0' },
  { label: 'Todas', value: '' },
];

const TIPOS_FILTRO: OpcionFiltro[] = [
  { label: 'Todos', value: '' },
  { label: 'Entero', value: 'entero' },
  { label: 'Fraccionario', value: 'fraccionario' },
];

const ORDENES: OpcionOrden[] = [
  { label: 'Nombre A–Z', campo: 'nombre', direccion: 'asc' },
  { label: 'Nombre Z–A', campo: 'nombre', direccion: 'desc' },
  { label: 'Más recientes', campo: 'created_at', direccion: 'desc' },
  { label: 'Más antiguas', campo: 'created_at', direccion: 'asc' },
];

const CLAVES_URL = [
  'q',
  'filtro_activo',
  'filtro_tipo',
  'sort_field',
  'sort_order',
] as const;

interface UnidadVista extends UnidadMedida {
  tipoEtiqueta: string;
}

/**
 * Catalogo transversal (ver 04_ESPECIFICACION_FRONTEND_UX.md §9, tipo
 * "Catalogo", una sola ruta): el backend no tiene GET /unidades-medida/{id}
 * y devuelve la lista completa; el alta/edicion se resuelve sobre la lista.
 * Ninguna ruta del modulo exige permiso.
 */
@Component({
  selector: 'nucleo-unidades-medida-list',
  standalone: true,
  imports: [
    BotonCrearComponent,
    BtnEnviarComponent,
    CampoComponent,
    FiltroBusquedaComponent,
    FiltroOrdenComponent,
    FiltroSeleccionComponent,
    FilterBarComponent,
    FormsModule,
    MatButton,
    MatCheckboxModule,
    ModalComponent,
    PageComponent,
    PageHeaderComponent,
    SelectFiltroComponent,
    TablaComponent,
  ],
  templateUrl: './unidades-medida-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UnidadesMedidaListComponent implements OnInit {
  /** Límites del cuerpo de la petición, leídos del contrato (UI-11b). */
  protected readonly limites = limitesDe('/unidades-medida', 'post');
  private readonly unidadMedidaService = inject(UnidadMedidaService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly toast = inject(ToastService);
  private readonly filtrosUrl = inject(FiltrosUrlService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly tipos = TIPOS;
  protected readonly estados = ESTADOS;
  protected readonly tiposFiltro = TIPOS_FILTRO;
  protected readonly ordenes = ORDENES;
  protected readonly unidades = signal<UnidadMedida[]>([]);
  protected readonly cargando = signal(true);
  protected readonly primeraCarga = signal(true);
  protected readonly error = signal(false);
  protected readonly busqueda = signal('');
  protected readonly filtroActivo = signal('1');
  protected readonly tipoFiltro = signal('');
  protected readonly total = signal(0);
  protected readonly filtrosAplicadosBackend = signal<Record<string, unknown>>({});
  private readonly ultimoEvento = signal<DataTableLazyEvent>({
    first: 0,
    rows: 25,
    sortField: null,
    sortOrder: null,
    filters: {},
  });
  private readonly busquedaSubject = new Subject<string>();
  private readonly carga = new Subject<DataTableLazyEvent>();
  protected readonly resumenFiltros = computed<FiltroAplicado[]>(() => {
    const filtros: FiltroAplicado[] = [];
    if (this.filtroActivo() === '1') filtros.push({ etiqueta: 'Solo activas', valor: '' });
    if (this.filtroActivo() === '0') filtros.push({ etiqueta: 'Solo inactivas', valor: '' });
    if (this.tipoFiltro() !== '') {
      const tipo = TIPOS_FILTRO.find((opcion) => opcion.value === this.tipoFiltro());
      filtros.push({ etiqueta: 'tipo', valor: tipo?.label ?? this.tipoFiltro() });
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
  protected readonly estadoPagina = computed<EstadoPagina>(() =>
    this.primeraCarga() ? 'cargando' : this.error() ? 'error' : 'listo',
  );
  protected readonly metaListado = computed<MetaListado>(() => ({
    total: this.total(),
    page: Math.floor(this.ultimoEvento().first / (this.ultimoEvento().rows || 25)) + 1,
    rows: this.ultimoEvento().rows || 25,
    filtros_aplicados: this.filtrosAplicadosBackend(),
    permisos: {},
  }));
  protected readonly esInactiva = (fila: UnidadVista): boolean => !fila.activo;
  protected readonly filas = computed<UnidadVista[]>(() =>
    this.unidades().map((unidad) => ({
      ...unidad,
      tipoEtiqueta: unidad.tipo === 'entero' ? 'Entero' : 'Fraccionario',
    })),
  );
  protected readonly columnas: ColumnaListado<UnidadVista>[] = [
    { tipo: 'principal', campo: 'nombre', encabezado: 'Nombre', apoyo: 'abreviatura', ordenable: true },
    { tipo: 'texto', campo: 'tipoEtiqueta', encabezado: 'Tipo' },
    {
      tipo: 'acciones',
      acciones: () => [{ tipo: 'editar' }, { tipo: 'eliminar' }],
    },
  ];

  protected readonly mostrarFormulario = signal(false);
  protected readonly unidadEnEdicion = signal<UnidadMedida | null>(null);
  protected readonly nombre = signal('');
  protected readonly abreviatura = signal('');
  protected readonly tipo = signal<TipoUnidadMedida>('entero');
  protected readonly activo = signal(true);
  protected readonly guardando = signal(false);

  ngOnInit(): void {
    this.leerUrl();
    this.busquedaSubject
      .pipe(debounceTime(300), takeUntilDestroyed(this.destroyRef))
      .subscribe((texto) => {
        this.busqueda.set(texto);
        this.cargar({ ...this.ultimoEvento(), first: 0 });
      });
    this.carga
      .pipe(
        switchMap((evento) =>
          this.unidadMedidaService
            .listar({ ...evento, filtros: this.parametros() }, this.busqueda())
            .pipe(
              catchError(() => {
                this.cargando.set(false);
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
          const pagina = respuesta as UnidadesMedidaPagina;
          const data = Array.isArray(respuesta) ? respuesta : pagina.data;
          this.unidades.set(data);
          this.total.set(Array.isArray(respuesta) ? respuesta.length : pagina.total);
          this.filtrosAplicadosBackend.set(Array.isArray(respuesta) ? {} : pagina.filtrosAplicados ?? {});
          this.cargando.set(false);
          this.primeraCarga.set(false);
        },
        error: () => {
          this.error.set(true);
          this.cargando.set(false);
          this.primeraCarga.set(false);
        },
      });
    this.cargar();
  }

  abrirNueva(): void {
    this.unidadEnEdicion.set(null);
    this.nombre.set('');
    this.abreviatura.set('');
    this.tipo.set('entero');
    this.activo.set(true);
    this.mostrarFormulario.set(true);
  }

  abrirEditar(unidad: UnidadMedida): void {
    this.unidadEnEdicion.set(unidad);
    this.nombre.set(unidad.nombre);
    this.abreviatura.set(unidad.abreviatura);
    this.tipo.set(unidad.tipo);
    this.activo.set(unidad.activo);
    this.mostrarFormulario.set(true);
  }

  cerrarFormulario(): void {
    this.mostrarFormulario.set(false);
  }

  guardar(): void {
    const nombre = this.nombre().trim();
    const abreviatura = this.abreviatura().trim();
    if (!nombre || !abreviatura) return;

    const payload: UnidadMedidaFormPayload = { nombre, abreviatura, tipo: this.tipo(), activo: this.activo() };
    const enEdicion = this.unidadEnEdicion();

    this.guardando.set(true);
    const operacion = enEdicion
      ? this.unidadMedidaService.actualizar(enEdicion.id, payload)
      : this.unidadMedidaService.crear(payload);

    operacion.subscribe({
      next: () => {
        this.guardando.set(false);
        this.mostrarFormulario.set(false);
        this.toast.success(enEdicion ? 'Unidad de medida actualizada.' : 'Unidad de medida creada.');
        this.cargar();
      },
      error: (error: HttpErrorResponse) => {
        this.guardando.set(false);
        this.toast.error(mensajeError(error, 'No se pudo guardar la unidad de medida.'));
      },
    });
  }

  async eliminar(unidad: UnidadMedida): Promise<void> {
    const confirmado = await this.confirmDialog.confirm({
      message: `¿Eliminar la unidad de medida "${unidad.nombre}"? Esta acción no se puede deshacer.`,
      header: 'Eliminar unidad de medida',
      severity: 'danger',
    });
    if (!confirmado) return;

    this.unidadMedidaService.eliminar(unidad.id).subscribe({
      next: () => {
        this.toast.success('Unidad de medida eliminada.');
        this.cargar();
      },
      error: (error: HttpErrorResponse) => {
        this.toast.error(mensajeError(error, 'No se pudo eliminar la unidad de medida.'));
      },
    });
  }

  protected onAccionVista(fila: UnidadVista, accion: { tipo: string }): void {
    if (accion.tipo === 'editar') this.abrirEditar(fila);
    if (accion.tipo === 'eliminar') void this.eliminar(fila);
  }

  onBuscarInput(texto: string): void {
    this.busquedaSubject.next(texto);
  }

  protected onEstadoCambio(valor: string | null): void {
    this.filtroActivo.set(valor ?? '');
    this.cargar({ ...this.ultimoEvento(), first: 0 });
  }

  protected onTipoCambio(valor: string | null): void {
    this.tipoFiltro.set(valor ?? '');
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

  protected onCambio(cambio: CambioListado): void {
    this.cargar({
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
    this.filtroActivo.set('1');
    this.tipoFiltro.set('');
    this.ultimoEvento.set({ ...this.ultimoEvento(), first: 0, sortField: null, sortOrder: null });
    this.cargar(this.ultimoEvento());
  }

  protected reintentar(): void {
    this.cargar(this.ultimoEvento());
  }

  protected cargar(evento?: DataTableLazyEvent): void {
    const siguiente = evento ?? this.ultimoEvento();
    this.ultimoEvento.set(siguiente);
    this.cargando.set(true);
    this.error.set(false);
    this.escribirUrl();
    this.carga.next(siguiente);
  }

  private parametros(): FiltrosUnidadesMedida {
    return {
      filtro_activo: this.filtroActivo(),
      filtro_tipo: this.tipoFiltro(),
    };
  }

  private leerUrl(): void {
    const url = this.filtrosUrl.leer(CLAVES_URL);
    if (url['q'] !== undefined) this.busqueda.set(url['q']);
    if (url['filtro_activo'] !== undefined) this.filtroActivo.set(url['filtro_activo']);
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
      filtro_activo: this.filtroActivo(),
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
}
