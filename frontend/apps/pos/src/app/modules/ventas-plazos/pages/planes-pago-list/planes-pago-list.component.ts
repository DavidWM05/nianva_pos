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
import { BotonCrearComponent } from '@nianva/ui-actions';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { BuscadorEntidad, DataTableLazyEvent, EntidadBuscable, EntidadSelectorComponent } from '@nianva/ui-shared';
import { Subject, catchError, debounceTime, of, switchMap } from 'rxjs';

import { BUSCADOR_CLIENTE } from '../../../../core/buscadores-entidad.tokens';
import { FiltrosPlanesPago, PlanesPagoPermisos, PlanPago, PlanPagoService } from '@nianva/domain-ventas-plazos';

const PERMISOS_VACIOS: PlanesPagoPermisos = { crear: false };
const buscadorVacio: BuscadorEntidad<EntidadBuscable<string>> = { buscar: () => of([]), obtener: (id: string) => of({ id, nombre: '#' + id }) };
const SINO: OpcionFiltro[] = [{ label: 'Todos', value: '' }, { label: 'Solo con saldo', value: '1' }];
const VENCIDAS: OpcionFiltro[] = [{ label: 'Todas', value: '' }, { label: 'Con cuotas vencidas', value: '1' }];
const ORDENES: OpcionOrden[] = [
  { label: 'Más recientes', campo: 'created_at', direccion: 'desc' },
  { label: 'Más antiguos', campo: 'created_at', direccion: 'asc' },
  { label: 'Saldo mayor a menor', campo: 'saldo_pendiente', direccion: 'desc' },
];
const CLAVES_URL = ['q', 'filtro_cliente_id', 'filtro_con_saldo', 'filtro_cuotas_vencidas', 'filtro_fecha_inicio_desde', 'filtro_fecha_inicio_hasta', 'sort_field', 'sort_order'] as const;

type FilaSaldo = PlanPago & { clienteTexto: string; folioTexto: string };

@Component({
  selector: 'nucleo-planes-pago-list',
  standalone: true,
  imports: [PageHeaderComponent, PageComponent, FilterBarComponent, FiltroBusquedaComponent, FiltroRangoComponent, FiltroSeleccionComponent, FiltroOrdenComponent, TablaComponent, BotonCrearComponent, EntidadSelectorComponent],
  templateUrl: './planes-pago-list.component.html',
  styleUrl: './planes-pago-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlanesPagoListComponent {
  private readonly planPagoService = inject(PlanPagoService);
  private readonly router = inject(Router);
  private readonly filtrosUrl = inject(FiltrosUrlService);
  protected readonly buscadorCliente = inject(BUSCADOR_CLIENTE, { optional: true }) ?? buscadorVacio;

  protected readonly planes = signal<PlanPago[]>([]);
  protected readonly total = signal(0);
  protected readonly loading = signal(false);
  protected readonly permisos = signal<PlanesPagoPermisos>(PERMISOS_VACIOS);
  protected readonly busqueda = signal('');
  protected readonly clienteFiltroId = signal<string | null>(null);
  protected readonly clienteNombre = signal<string | null>(null);
  protected readonly conSaldo = signal(false);
  protected readonly cuotasVencidas = signal(false);
  protected readonly fechaDesde = signal<string | null>(null);
  protected readonly fechaHasta = signal<string | null>(null);
  protected readonly saldoOpciones = SINO;
  protected readonly vencidasOpciones = VENCIDAS;
  protected readonly ordenes = ORDENES;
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
    this.carga.pipe(
      switchMap((evento) => this.planPagoService.listar({ ...evento, filtros: this.parametros() }, this.busqueda()).pipe(
        catchError(() => { this.loading.set(false); this.primeraCarga.set(false); this.error.set(true); return of(null); }),
      )),
    ).subscribe({
      next: (respuesta) => {
        if (respuesta === null) return;
        this.planes.set(respuesta.data);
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

  onBuscarInput(texto: string): void { this.busquedaSubject.next(texto); }

  onClienteSeleccionado(id: string | null): void {
    this.clienteFiltroId.set(id);
    if (id === null) this.clienteNombre.set(null);
    else {
      const peticion = this.buscadorCliente.obtener(id);
      peticion?.subscribe((cliente) => this.clienteNombre.set(cliente.nombre));
    }
    this.cargar({ ...this.ultimoEvento(), first: 0 });
  }

  onConSaldoSeleccion(valor: string | null): void { this.conSaldo.set(valor === '1'); this.cargar({ ...this.ultimoEvento(), first: 0 }); }
  onVencidasSeleccion(valor: string | null): void { this.cuotasVencidas.set(valor === '1'); this.cargar({ ...this.ultimoEvento(), first: 0 }); }
  onFechaCambio(rango: { desde: string | number | null; hasta: string | number | null }): void {
    this.fechaDesde.set(rango.desde === null || rango.desde === '' ? null : String(rango.desde));
    this.fechaHasta.set(rango.hasta === null || rango.hasta === '' ? null : String(rango.hasta));
    this.cargar({ ...this.ultimoEvento(), first: 0 });
  }
  onOrdenCambio(orden: { campo: string; direccion: 'asc' | 'desc' }): void { this.cargar({ ...this.ultimoEvento(), first: 0, sortField: orden.campo, sortOrder: orden.direccion === 'desc' ? -1 : 1 }); }
  onLazyLoad(evento: DataTableLazyEvent): void { this.cargar(evento); }
  irADetalle(plan: PlanPago): void { this.router.navigate(['/ventas-plazos', plan.id]); }
  reintentar(): void { this.cargar(this.ultimoEvento()); }
  onCambio(evento: CambioListado): void { this.onLazyLoad({ first: (evento.page - 1) * evento.rows, rows: evento.rows, sortField: evento.sortField, sortOrder: evento.sortOrder === 'asc' ? 1 : evento.sortOrder === 'desc' ? -1 : null, filters: {} }); }
  limpiarFiltros(): void {
    this.busqueda.set(''); this.clienteFiltroId.set(null); this.clienteNombre.set(null); this.conSaldo.set(false); this.cuotasVencidas.set(false); this.fechaDesde.set(null); this.fechaHasta.set(null);
    this.ultimoEvento.set({ ...this.ultimoEvento(), first: 0, sortField: null, sortOrder: null }); this.cargar(this.ultimoEvento());
  }

  private cargar(evento: DataTableLazyEvent): void { this.ultimoEvento.set(evento); this.loading.set(true); this.error.set(false); this.escribirUrl(); this.carga.next(evento); }
  protected readonly primeraCarga = signal(true);
  protected readonly error = signal(false);
  protected readonly estado = computed(() => this.primeraCarga() && this.loading() ? 'cargando' : this.error() ? 'error' : 'listo');
  protected readonly resumenFiltros = computed<FiltroAplicado[]>(() => {
    const filtros: FiltroAplicado[] = [];
    if (this.busqueda().trim()) filtros.push({ etiqueta: 'búsqueda', valor: '«' + this.busqueda().trim() + '»' });
    if (this.clienteFiltroId() !== null) filtros.push({ etiqueta: 'cliente', valor: this.clienteNombre() ?? '#' + this.clienteFiltroId() });
    if (this.conSaldo()) filtros.push({ etiqueta: 'con saldo', valor: '' });
    if (this.cuotasVencidas()) filtros.push({ etiqueta: 'cuotas vencidas', valor: '' });
    if (this.fechaDesde() !== null) filtros.push({ etiqueta: 'inicio desde', valor: this.fechaDesde()! });
    if (this.fechaHasta() !== null) filtros.push({ etiqueta: 'inicio hasta', valor: this.fechaHasta()! });
    return filtros;
  });
  protected readonly hayFiltros = computed(() => this.resumenFiltros().length > 0);
  protected readonly fichaOrden = computed(() => this.ultimoEvento().sortField === null ? 'created_at:desc' : this.ultimoEvento().sortField + ':' + (this.ultimoEvento().sortOrder === -1 ? 'desc' : 'asc'));
  protected readonly meta = computed<MetaListado>(() => ({ total: this.total(), page: Math.floor(this.ultimoEvento().first / (this.ultimoEvento().rows || 25)) + 1, rows: this.ultimoEvento().rows || 25, filtros_aplicados: this.filtrosAplicadosBackend(), permisos: { ...this.permisos() } }));
  protected readonly filas = computed<FilaSaldo[]>(() => this.planes().map(fila => ({ ...fila, clienteTexto: fila.cliente?.nombre ?? 'Sin cliente', folioTexto: fila.folio ?? 'Sin definir' })));
  protected readonly columnas: ColumnaListado<FilaSaldo>[] = [{ tipo: 'principal', campo: 'folioTexto', encabezado: 'Folio' }, { tipo: 'texto', campo: 'clienteTexto', encabezado: 'Cliente' }, { tipo: 'dinero', campo: 'monto_total', encabezado: 'Monto total' }, { tipo: 'cantidad', campo: 'numero_cuotas', encabezado: 'Cuotas' }, { tipo: 'texto', campo: 'periodicidad', encabezado: 'Periodicidad' }, { tipo: 'fecha', campo: 'fecha_inicio', encabezado: 'Fecha inicio', ordenable: true }, { tipo: 'acciones', acciones: () => [{ tipo: 'ver' }] }];

  private leerUrl(): void {
    const url = this.filtrosUrl.leer(CLAVES_URL);
    if (url['q'] !== undefined) this.busqueda.set(url['q']);
    if (url['filtro_cliente_id'] !== undefined) { const id = url['filtro_cliente_id']; this.clienteFiltroId.set(id); this.buscadorCliente.obtener(id).subscribe((cliente) => this.clienteNombre.set(cliente.nombre)); }
    if (url['filtro_con_saldo'] === '1') this.conSaldo.set(true);
    if (url['filtro_cuotas_vencidas'] === '1') this.cuotasVencidas.set(true);
    if (url['filtro_fecha_inicio_desde'] !== undefined) this.fechaDesde.set(url['filtro_fecha_inicio_desde']);
    if (url['filtro_fecha_inicio_hasta'] !== undefined) this.fechaHasta.set(url['filtro_fecha_inicio_hasta']);
    if (url['sort_field'] !== undefined) this.ultimoEvento.update((evento) => ({ ...evento, sortField: url['sort_field'], sortOrder: url['sort_order'] === 'desc' ? -1 : 1 }));
  }
  private parametros(): FiltrosPlanesPago {
    return {
      ...(this.clienteFiltroId() === null ? {} : { filtro_cliente_id: this.clienteFiltroId()! }),
      ...(this.conSaldo() ? { filtro_con_saldo: true } : {}),
      ...(this.cuotasVencidas() ? { filtro_cuotas_vencidas: true } : {}),
      ...(this.fechaDesde() === null ? {} : { filtro_fecha_inicio_desde: this.fechaDesde()! }),
      ...(this.fechaHasta() === null ? {} : { filtro_fecha_inicio_hasta: this.fechaHasta()! }),
    };
  }
  private escribirUrl(): void {
    this.filtrosUrl.escribir({ q: this.busqueda().trim(), filtro_cliente_id: this.clienteFiltroId(), filtro_con_saldo: this.conSaldo() ? '1' : null, filtro_cuotas_vencidas: this.cuotasVencidas() ? '1' : null, filtro_fecha_inicio_desde: this.fechaDesde(), filtro_fecha_inicio_hasta: this.fechaHasta(), sort_field: this.ultimoEvento().sortField, sort_order: this.ultimoEvento().sortField === null ? null : this.ultimoEvento().sortOrder === -1 ? 'desc' : 'asc' });
  }
}
