import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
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
  FiltroRangoComponent,
  FiltrosUrlService,
  FiltroAplicado,
  OpcionOrden,
} from '@nianva/ui-data';
import { PageComponent, PageHeaderComponent } from '@nianva/ui-layout';
import { Subject, catchError, of, switchMap } from 'rxjs';

import { ConteoInventarioListadoService, type FiltrosConteoInventarioListado, type ConteoInventario } from '@nianva/domain-inventario';

/**
 * Listado de conteos (UI-09), creado con el generador ui-listado. El detalle se abre
 * desde la accion Ver, nunca al hacer clic en la fila.
 */
@Component({
  selector: 'nucleo-conteos-listado',
  standalone: true,
  imports: [PageHeaderComponent, PageComponent, FilterBarComponent, FiltroBusquedaComponent, FiltroSeleccionComponent, FiltroOrdenComponent, FiltroRangoComponent, TablaComponent, BotonCrearComponent],
  templateUrl: './conteos-listado.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConteosListadoComponent {
  private readonly sesion = inject(SesionActualService);
  protected readonly puedeCrear = computed(() => this.sesion.visible('inventario.contar') && !this.sesion.soloLectura());
  protected readonly puedeFiltrarSucursal = computed(() => this.sesion.sesion()?.permisos.includes('sucursales.todas') === true);
  private readonly servicio = inject(ConteoInventarioListadoService);
  private readonly router = inject(Router);
  private readonly ruta = inject(ActivatedRoute);

  protected readonly columnas: ColumnaListado<ConteoInventario>[] = [
    { tipo: 'principal', campo: 'folio', encabezado: 'Folio' },
    {
      tipo: 'acciones',
      acciones: () => [{ tipo: 'ver' }],
    },
  ];

  protected readonly filas = signal<ConteoInventario[]>([]);
  protected readonly meta = signal<MetaListado | null>(null);
  protected readonly cargando = signal(false);
  protected readonly fallo = signal(false);
  private readonly filtrosUrl = inject(FiltrosUrlService);
  private readonly carga = new Subject<void>();
  private readonly porDefecto: FiltrosConteoInventarioListado = { filtro_estado: '' };
  private readonly url = this.filtrosUrl.leer(['sort_field', 'sort_order']);
  protected readonly filtros = signal<FiltrosConteoInventarioListado>({
    ...this.porDefecto,
    ...this.filtrosUrl.leer(['q', 'filtro_estado', 'filtro_fecha_desde', 'filtro_fecha_hasta', 'filtro_sucursal_id']),
  });
  protected readonly busqueda = computed(() => this.filtros().q ?? '');
  protected readonly estados = [
    { label: 'Todos', value: '' },
    { label: 'Borrador', value: 'borrador' },
    { label: 'Aplicado', value: 'aplicado' },
    { label: 'Cancelado', value: 'cancelado' },
  ];
  protected readonly ordenes: OpcionOrden[] = [
    { label: 'Más recientes', campo: 'created_at', direccion: 'desc' },
    { label: 'Más antiguos', campo: 'created_at', direccion: 'asc' },
  ];
  private readonly ordenInicial = this.ordenes[0];
  private readonly orden = signal(this.ordenes.find(
    ({ campo, direccion }) => campo === this.url['sort_field'] && direccion === this.url['sort_order'],
  ) ?? this.ordenInicial);
  protected readonly fichaOrden = computed(() => this.orden().campo + ':' + this.orden().direccion);
  private readonly filtrosAplicados = signal<Record<string, unknown>>({});
  protected readonly resumenFiltros = computed<FiltroAplicado[]>(() => {
    const aplicados = this.filtrosAplicados();
    const resumen: FiltroAplicado[] = [];
    const q = aplicados['q'];
    if (typeof q === 'string') resumen.push({ etiqueta: 'Búsqueda', valor: q });
    const estado = aplicados['estado'];
    const opcion = this.estados.find(({ value }) => value === String(estado === true ? 1 : estado === false ? 0 : estado));
    if (opcion) resumen.push({ etiqueta: 'Estado', valor: opcion.label });
    for (const [clave, etiqueta] of [['fecha_desde', 'Desde'], ['fecha_hasta', 'Hasta']]) {
      const fecha = aplicados[clave];
      if (typeof fecha === 'string') resumen.push({ etiqueta, valor: fecha });
    }
    const sucursal = this.filtros().filtro_sucursal_id;
    if (this.puedeFiltrarSucursal() && sucursal) resumen.push({ etiqueta: 'Sucursal', valor: sucursal });
    return resumen;
  });
  protected readonly hayFiltros = computed(() => {
    const filtros = this.filtros();
    return Boolean(filtros.q || filtros.filtro_fecha_desde || filtros.filtro_fecha_hasta || filtros.filtro_sucursal_id)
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

  protected cambiarSucursal(texto: string): void {
    this.actualizarFiltros({ filtro_sucursal_id: texto.trim() || undefined });
  }

  protected cambiarFechas(rango: { desde: string | number | null; hasta: string | number | null }): void {
    this.actualizarFiltros({
      filtro_fecha_desde: typeof rango.desde === 'string' ? rango.desde : undefined,
      filtro_fecha_hasta: typeof rango.hasta === 'string' ? rango.hasta : undefined,
    });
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

  private actualizarFiltros(filtros: FiltrosConteoInventarioListado): void {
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

  protected ejecutar(evento: { fila: ConteoInventario; accion: AccionEmitida }): void {
    if (evento.accion.tipo === 'ver' || evento.accion.tipo === 'editar') {
      void this.router.navigate([evento.fila.id], { relativeTo: this.ruta });
    }
  }
}
