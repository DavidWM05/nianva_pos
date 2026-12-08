import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { MatButton } from '@angular/material/button';
import { ActivatedRoute, Router } from '@angular/router';
import { SesionActualService } from '@nianva/domain-sesion';
import { BotonCrearComponent, AccionEmitida } from '@nianva/ui-actions';
import {
  CambioListado,
  ColumnaListado,
  FilterBarComponent,
  FiltroBusquedaComponent,
  MetaListado,
  TablaComponent,
  FiltroSeleccionComponent,
  FiltroOrdenComponent,
  FiltrosUrlService,
  FiltroAplicado,
  OpcionOrden,
} from '@nianva/ui-data';
import { PageComponent, PageHeaderComponent } from '@nianva/ui-layout';
import { Subject, catchError, of, switchMap } from 'rxjs';

import { TraspasoListadoService, TraspasoService, type FiltrosTraspasoListado, type Traspaso } from '@nianva/domain-inventario';

/**
 * Listado de traspasos entre sucursales (UI-09, C4), creado con el generador ui-listado. El
 * servidor ya limita a los de la sucursal del usuario, como origen o como destino, salvo con
 * `sucursales.todas`. El filtro rápido deja los que vienen en camino a la sucursal del usuario.
 * El detalle se abre desde la acción Ver, nunca al hacer clic en la fila.
 */
@Component({
  selector: 'nucleo-traspasos-listado',
  standalone: true,
  imports: [
    PageHeaderComponent, PageComponent, FilterBarComponent, FiltroBusquedaComponent, FiltroSeleccionComponent,
    FiltroOrdenComponent, TablaComponent, BotonCrearComponent, MatButton,
  ],
  templateUrl: './traspasos-listado.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TraspasosListadoComponent {
  private readonly sesion = inject(SesionActualService);
  private readonly servicio = inject(TraspasoListadoService);
  private readonly traspasos = inject(TraspasoService);
  private readonly router = inject(Router);
  private readonly ruta = inject(ActivatedRoute);

  protected readonly puedeCrear = computed(() => this.sesion.visible('inventario.traspasar') && !this.sesion.soloLectura());
  /** La sucursal del usuario, para el filtro rápido; null si la sesión no la trae. */
  protected readonly miSucursal = computed(() => this.sesion.sesion()?.sucursal?.id?.toString() ?? null);

  protected readonly columnas: ColumnaListado<Traspaso>[] = [
    { tipo: 'principal', campo: 'folio', encabezado: 'Folio' },
    { tipo: 'estado', campo: 'estado', encabezado: 'Estado', entidad: 'traspaso' },
    { tipo: 'texto', campo: 'sucursal_origen_nombre', encabezado: 'Origen' },
    { tipo: 'texto', campo: 'sucursal_destino_nombre', encabezado: 'Destino' },
    { tipo: 'fechaHora', campo: 'enviado_en', encabezado: 'Enviado' },
    {
      tipo: 'acciones',
      acciones: () => [{ tipo: 'ver' }],
    },
  ];

  protected readonly filas = signal<Traspaso[]>([]);
  protected readonly meta = signal<MetaListado | null>(null);
  protected readonly cargando = signal(false);
  protected readonly fallo = signal(false);
  private readonly filtrosUrl = inject(FiltrosUrlService);
  private readonly carga = new Subject<void>();
  private readonly porDefecto: FiltrosTraspasoListado = { filtro_estado: '' };
  private readonly url = this.filtrosUrl.leer(['sort_field', 'sort_order']);
  protected readonly filtros = signal<FiltrosTraspasoListado>({
    ...this.porDefecto,
    ...this.filtrosUrl.leer(['q', 'filtro_estado', 'filtro_sucursal_origen_id', 'filtro_sucursal_destino_id']),
  });
  protected readonly busqueda = computed(() => this.filtros().q ?? '');
  protected readonly estados = [
    { label: 'Todos', value: '' },
    { label: 'En tránsito', value: 'en_transito' },
    { label: 'Recibido', value: 'recibido' },
    { label: 'Cancelado', value: 'cancelado' },
  ];
  private readonly sucursales = toSignal(this.traspasos.sucursales().pipe(catchError(() => of([]))), { initialValue: [] });
  protected readonly opcionesSucursal = computed(() => [
    { label: 'Todas', value: '' },
    ...this.sucursales().map(({ id, nombre }) => ({ label: nombre, value: String(id) })),
  ]);
  protected readonly ordenes: OpcionOrden[] = [
    { label: 'Más recientes', campo: 'enviado_en', direccion: 'desc' },
    { label: 'Más antiguos', campo: 'enviado_en', direccion: 'asc' },
    { label: 'Folio', campo: 'folio', direccion: 'asc' },
  ];
  private readonly ordenInicial = this.ordenes[0];
  private readonly orden = signal(this.ordenes.find(
    ({ campo, direccion }) => campo === this.url['sort_field'] && direccion === this.url['sort_order'],
  ) ?? this.ordenInicial);
  protected readonly fichaOrden = computed(() => this.orden().campo + ':' + this.orden().direccion);
  /** Activo cuando la URL ya pide lo que pide el filtro rápido. */
  protected readonly enCaminoAMiSucursal = computed(() => {
    const filtros = this.filtros();
    return this.miSucursal() !== null && filtros.filtro_estado === 'en_transito'
      && filtros.filtro_sucursal_destino_id === this.miSucursal();
  });
  private readonly filtrosAplicados = signal<Record<string, unknown>>({});
  protected readonly resumenFiltros = computed<FiltroAplicado[]>(() => {
    const aplicados = this.filtrosAplicados();
    const resumen: FiltroAplicado[] = [];
    const q = aplicados['q'];
    if (typeof q === 'string') resumen.push({ etiqueta: 'Búsqueda', valor: q });
    const estado = this.estados.find(({ value }) => value !== '' && value === aplicados['estado']);
    if (estado) resumen.push({ etiqueta: 'Estado', valor: estado.label });
    for (const [clave, etiqueta] of [['sucursal_origen_id', 'Origen'], ['sucursal_destino_id', 'Destino']] as const) {
      const id = aplicados[clave];
      if (id !== undefined && id !== null) {
        resumen.push({ etiqueta, valor: this.sucursales().find((sucursal) => String(sucursal.id) === String(id))?.nombre ?? String(id) });
      }
    }
    return resumen;
  });
  protected readonly hayFiltros = computed(() => {
    const filtros = this.filtros();
    return Boolean(filtros.q || filtros.filtro_sucursal_origen_id || filtros.filtro_sucursal_destino_id)
      || filtros.filtro_estado !== '' || this.orden() !== this.ordenInicial;
  });

  private cambio: CambioListado = { page: 1, rows: 25, sortField: null, sortOrder: null };

  constructor() {
    this.carga.pipe(
      switchMap(() => this.servicio.listar({
        ...this.cambio,
        sortField: this.orden().campo,
        sortOrder: this.orden().direccion,
        filtros: this.filtros(),
      }).pipe(catchError(() => of(null)))),
      takeUntilDestroyed(),
    ).subscribe((respuesta) => {
      this.cargando.set(false);
      this.fallo.set(respuesta === null);
      if (respuesta !== null) {
        this.filas.set(respuesta.data);
        this.meta.set(respuesta.meta);
        this.filtrosAplicados.set(respuesta.filtrosAplicados);
      }
    });
    this.cargar();
  }

  /** ui-tabla avisa al paginar u ordenar; la carga inicial ya se hizo en el constructor. */
  // La tabla controla la paginación y el selector controla el orden.
  protected alCambiar(cambio: CambioListado): void {
    if (cambio.page === this.cambio.page && cambio.rows === this.cambio.rows) return;
    this.cambio = cambio;
    this.cargar();
  }

  protected buscar(texto: string): void {
    this.actualizarFiltros({ q: texto.trim() || undefined });
  }

  protected cambiarEstado(estado: string | null): void {
    this.actualizarFiltros({ filtro_estado: estado ?? '' });
  }

  protected cambiarOrigen(id: string | null): void {
    this.actualizarFiltros({ filtro_sucursal_origen_id: id || undefined });
  }

  protected cambiarDestino(id: string | null): void {
    this.actualizarFiltros({ filtro_sucursal_destino_id: id || undefined });
  }

  /** Filtro rápido: lo que viene en camino a la sucursal del usuario; otra pulsación lo quita. */
  protected alternarEnCamino(): void {
    const sucursal = this.miSucursal();
    if (sucursal === null) return;
    this.actualizarFiltros(this.enCaminoAMiSucursal()
      ? { filtro_estado: '', filtro_sucursal_destino_id: undefined }
      : { filtro_estado: 'en_transito', filtro_sucursal_destino_id: sucursal });
  }

  protected cambiarOrden(orden: Pick<OpcionOrden, 'campo' | 'direccion'>): void {
    this.orden.set(this.ordenes.find(
      ({ campo, direccion }) => campo === orden.campo && direccion === orden.direccion,
    ) ?? this.ordenInicial);
    this.aplicar();
  }

  protected limpiar(): void {
    this.filtros.set(this.porDefecto);
    this.orden.set(this.ordenInicial);
    this.aplicar();
  }

  private actualizarFiltros(filtros: FiltrosTraspasoListado): void {
    this.filtros.update((actuales) => ({ ...actuales, ...filtros }));
    this.aplicar();
  }

  private aplicar(): void {
    this.cambio = { ...this.cambio, page: 1 };
    const { campo, direccion } = this.orden();
    this.filtrosUrl.escribir({ ...this.filtros(), sort_field: campo, sort_order: direccion });
    this.cargar();
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.fallo.set(false);
    this.carga.next();
  }

  protected ejecutar(evento: { fila: Traspaso; accion: AccionEmitida }): void {
    if (evento.accion.tipo === 'ver' || evento.accion.tipo === 'editar') {
      void this.router.navigate([evento.fila.id], { relativeTo: this.ruta });
    }
  }
}
