import { aCentavos, DineroPipe, FechaPipe, restarDinero } from '@nianva/ui-format';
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
import { Router } from '@angular/router';
import { DataTableLazyEvent } from '@nianva/ui-shared';
import { Subject, catchError, debounceTime, of, switchMap } from 'rxjs';

import { Apartado, ApartadoService, ApartadosListaPermisos, FiltrosApartados } from '@nianva/domain-apartados';

type FilaListado = Apartado & { folioTexto: string; clienteTexto: string; saldo: number; avanceTexto: string; avancePorcentaje: number; vencimientoTexto: string };

const PERMISOS_VACIOS: ApartadosListaPermisos = { crear: false };

/** Umbral para marcar un apartado activo como "por vencer" en la lista. */
const DIAS_AVISO_VENCIMIENTO = 7;

const ESTADOS: OpcionFiltro[] = [
  { label: 'Todos', value: '' },
  { label: 'Activos', value: 'activo' },
  { label: 'Completados', value: 'completado' },
  { label: 'Cancelados', value: 'cancelado' },
];

const VENCIMIENTOS: OpcionFiltro[] = [
  { label: 'Todos', value: '' },
  { label: 'Vencidos', value: 'vencidos' },
  { label: 'Por vencer', value: 'por_vencer' },
];

const SALDOS: OpcionFiltro[] = [
  { label: 'Todos', value: '' },
  { label: 'Con saldo', value: 'con_saldo' },
];

const ORDENES: OpcionOrden[] = [
  { label: 'Más recientes', campo: 'fecha_creacion', direccion: 'desc' },
  { label: 'Más antiguos', campo: 'fecha_creacion', direccion: 'asc' },
  { label: 'Vencimiento próximo', campo: 'fecha_vencimiento', direccion: 'asc' },
  { label: 'Total mayor a menor', campo: 'total', direccion: 'desc' },
];

const CLAVES_URL = [
  'q',
  'filtro_estado',
  'filtro_vencidos',
  'filtro_por_vencer',
  'filtro_con_saldo',
  'filtro_fecha_creacion_desde',
  'filtro_fecha_creacion_hasta',
  'sort_field',
  'sort_order',
] as const;

/**
 * Lista de apartados -- sin creacion/edicion inline (a diferencia de
 * Cupones/Reglas de precio): "Nuevo apartado" navega a /apartados/nuevo,
 * el mismo tratamiento de pantalla completa que la venta de TPV (ver el
 * reporte), no un modal -- crear un apartado implica el mismo carrito
 * con cotizacion real que una venta, no un formulario corto.
 */
@Component({
  selector: 'nucleo-apartados-list',
  standalone: true,
  providers: [DineroPipe, FechaPipe],
  imports: [
    BotonCrearComponent,
    FiltroBusquedaComponent,
    FiltroOrdenComponent,
    FiltroRangoComponent,
    FiltroSeleccionComponent,
    FilterBarComponent,
    PageComponent,
    PageHeaderComponent,
    TablaComponent,
  ],
  templateUrl: './apartados-list.component.html',
  styleUrl: './apartados-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ApartadosListComponent {
  private readonly router = inject(Router);
  private readonly apartadoService = inject(ApartadoService);
  private readonly filtrosUrl = inject(FiltrosUrlService);

  protected readonly apartados = signal<Apartado[]>([]);
  protected readonly total = signal(0);
  protected readonly loading = signal(false);
  protected readonly permisos = signal<ApartadosListaPermisos>(PERMISOS_VACIOS);
  protected readonly busqueda = signal('');
  protected readonly estados = ESTADOS;
  protected readonly vencimientos = VENCIMIENTOS;
  protected readonly saldos = SALDOS;
  protected readonly ordenes = ORDENES;
  protected readonly estadoFiltro = signal('');
  protected readonly vencimientoFiltro = signal('');
  protected readonly saldoFiltro = signal('');
  protected readonly fechaDesde = signal<string | null>(null);
  protected readonly fechaHasta = signal<string | null>(null);
  private readonly filtrosAplicadosBackend = signal<Record<string, unknown>>({});

  private readonly ultimoEvento = signal<DataTableLazyEvent>({ first: 0, rows: 25, sortField: null, sortOrder: null, filters: {} });
  private readonly busquedaSubject = new Subject<string>();
  private readonly carga = new Subject<DataTableLazyEvent>();

  protected readonly error = signal(false);
  protected readonly primeraCarga = signal(true);
  protected readonly estado = computed(() => (this.primeraCarga() && this.loading() ? 'cargando' : this.error() ? 'error' : 'listo'));
  protected readonly meta = computed<MetaListado>(() => ({
    total: this.total(),
    page: Math.floor(this.ultimoEvento().first / (this.ultimoEvento().rows || 25)) + 1,
    rows: this.ultimoEvento().rows || 25,
    filtros_aplicados: this.filtrosAplicadosBackend(),
    permisos: { ...this.permisos() },
  }));
  protected readonly resumenFiltros = computed<FiltroAplicado[]>(() => {
    const filtros: FiltroAplicado[] = [];
    if (this.estadoFiltro() === 'activo') filtros.push({ etiqueta: 'Activos', valor: '' });
    if (this.estadoFiltro() === 'completado') filtros.push({ etiqueta: 'Completados', valor: '' });
    if (this.estadoFiltro() === 'cancelado') filtros.push({ etiqueta: 'Cancelados', valor: '' });
    if (this.busqueda().trim()) filtros.push({ etiqueta: 'búsqueda', valor: '«' + this.busqueda().trim() + '»' });
    if (this.vencimientoFiltro() === 'vencidos') filtros.push({ etiqueta: 'vencidos', valor: '' });
    if (this.vencimientoFiltro() === 'por_vencer') filtros.push({ etiqueta: 'por vencer', valor: '' });
    if (this.saldoFiltro() === 'con_saldo') filtros.push({ etiqueta: 'con saldo', valor: '' });
    if (this.fechaDesde() !== null) filtros.push({ etiqueta: 'creado desde', valor: this.fechaDesde()! });
    if (this.fechaHasta() !== null) filtros.push({ etiqueta: 'creado hasta', valor: this.fechaHasta()! });
    return filtros;
  });
  protected readonly hayFiltros = computed(() => this.resumenFiltros().length > 0);
  protected readonly fichaOrden = computed(() =>
    this.ultimoEvento().sortField === null
      ? 'fecha_creacion:desc'
      : this.ultimoEvento().sortField + ':' + (this.ultimoEvento().sortOrder === -1 ? 'desc' : 'asc'),
  );
  protected readonly filas = computed<FilaListado[]>(() => this.apartados().map(fila => ({ ...fila, folioTexto: fila.folio ?? 'Sin definir', clienteTexto: fila.cliente?.nombre ?? 'Sin definir', saldo: Math.max(0, aCentavos(restarDinero(fila.total, fila.total_abonado ?? '0.00'))) / 100, avanceTexto: this.dinero.transform(fila.total_abonado) + ' / ' + this.dinero.transform(fila.total), avancePorcentaje: this.porcentajeAbonado(fila), vencimientoTexto: fila.fecha_vencimiento ? this.fecha.transform(fila.fecha_vencimiento) + (this.estadoVencimiento(fila) === 'vencido' ? ' (vencido)' : this.estadoVencimiento(fila) === 'proximo' ? ' (por vencer)' : '') : 'Sin definir' })));
  protected readonly columnas: ColumnaListado<FilaListado>[] = [{ tipo: 'principal', campo: 'clienteTexto', encabezado: 'Cliente' }, { tipo: 'texto', campo: 'folioTexto', encabezado: 'Folio' }, { tipo: 'dinero', campo: 'total', encabezado: 'Total' }, { tipo: 'dinero', campo: 'saldo', encabezado: 'Saldo' }, { tipo: 'estado', campo: 'estado', encabezado: 'Estado', entidad: 'apartado' }, { tipo: 'texto', campo: 'avanceTexto', encabezado: 'Abonado' }, { tipo: 'porcentaje', campo: 'avancePorcentaje', encabezado: 'Avance' }, { tipo: 'texto', campo: 'vencimientoTexto', encabezado: 'Vencimiento' }, { tipo: 'acciones', acciones: () => [{ tipo: 'ver' }] }];

  private readonly dinero = inject(DineroPipe);
  private readonly fecha = inject(FechaPipe);

  constructor() {
    this.leerUrl();
    this.busquedaSubject.pipe(debounceTime(300), takeUntilDestroyed()).subscribe((texto) => {
      this.busqueda.set(texto);
      this.cargar({ ...this.ultimoEvento(), first: 0 });
    });
    this.carga
      .pipe(
        switchMap((evento) =>
          this.apartadoService.listar({ ...evento, filtros: this.parametros() }, this.busqueda()).pipe(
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
          this.apartados.set(respuesta.data);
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

  onEstadoCambio(valor: string | null): void {
    this.estadoFiltro.set(valor ?? '');
    this.cargar({ ...this.ultimoEvento(), first: 0 });
  }

  onVencimientoCambio(valor: string | null): void {
    this.vencimientoFiltro.set(valor ?? '');
    this.cargar({ ...this.ultimoEvento(), first: 0 });
  }

  onSaldoCambio(valor: string | null): void {
    this.saldoFiltro.set(valor ?? '');
    this.cargar({ ...this.ultimoEvento(), first: 0 });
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

  onCambio(evento: CambioListado): void {
    this.onLazyLoad({ first: (evento.page - 1) * evento.rows, rows: evento.rows, sortField: evento.sortField, sortOrder: evento.sortOrder === 'asc' ? 1 : evento.sortOrder === 'desc' ? -1 : null, filters: {} });
  }

  protected porcentajeAbonado(apartado: Apartado): number {
    const total = aCentavos(apartado.total);
    if (total <= 0) return 0;

    return Math.min(100, Math.round((aCentavos(apartado.total_abonado ?? 0) / total) * 100));
  }

  /**
   * null para apartados que ya no estan activos -- completado/cancelado
   * no necesitan un aviso de vencimiento, ya se resolvieron.
   */
  protected estadoVencimiento(apartado: Apartado): 'vencido' | 'proximo' | null {
    if (apartado.estado !== 'activo' || !apartado.fecha_vencimiento) return null;

    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const vencimiento = new Date(apartado.fecha_vencimiento);
    const diasRestantes = Math.floor((vencimiento.getTime() - hoy.getTime()) / (1000 * 60 * 60 * 24));

    if (diasRestantes < 0) return 'vencido';
    if (diasRestantes <= DIAS_AVISO_VENCIMIENTO) return 'proximo';

    return null;
  }

  reintentar(): void { this.cargar(this.ultimoEvento()); }

  limpiarFiltros(): void {
    this.busqueda.set('');
    this.estadoFiltro.set('');
    this.vencimientoFiltro.set('');
    this.saldoFiltro.set('');
    this.fechaDesde.set(null);
    this.fechaHasta.set(null);
    this.ultimoEvento.set({ ...this.ultimoEvento(), first: 0, sortField: null, sortOrder: null });
    this.cargar(this.ultimoEvento());
  }

  verFila(fila: Apartado): void { this.router.navigate(['/apartados', fila.id]); }

  private cargar(evento: DataTableLazyEvent): void {
    this.ultimoEvento.set(evento);
    this.loading.set(true);
    this.error.set(false);
    this.escribirUrl();
    this.carga.next(evento);
  }

  private leerUrl(): void {
    const url = this.filtrosUrl.leer(CLAVES_URL);
    if (url['q'] !== undefined) this.busqueda.set(url['q']);
    if (url['filtro_estado'] !== undefined) this.estadoFiltro.set(url['filtro_estado']);
    if (url['filtro_vencidos'] === '1') this.vencimientoFiltro.set('vencidos');
    if (url['filtro_por_vencer'] === '1') this.vencimientoFiltro.set('por_vencer');
    if (url['filtro_con_saldo'] === '1') this.saldoFiltro.set('con_saldo');
    if (url['filtro_fecha_creacion_desde'] !== undefined) this.fechaDesde.set(url['filtro_fecha_creacion_desde']);
    if (url['filtro_fecha_creacion_hasta'] !== undefined) this.fechaHasta.set(url['filtro_fecha_creacion_hasta']);
    if (url['sort_field'] !== undefined) {
      this.ultimoEvento.update((evento) => ({ ...evento, sortField: url['sort_field'], sortOrder: url['sort_order'] === 'desc' ? -1 : 1 }));
    }
  }

  private parametros(): FiltrosApartados {
    return {
      filtro_estado: this.estadoFiltro(),
      ...(this.vencimientoFiltro() === 'vencidos' ? { filtro_vencidos: true } : {}),
      ...(this.vencimientoFiltro() === 'por_vencer' ? { filtro_por_vencer: true } : {}),
      ...(this.saldoFiltro() === 'con_saldo' ? { filtro_con_saldo: true } : {}),
      ...(this.fechaDesde() === null ? {} : { filtro_fecha_creacion_desde: this.fechaDesde()! }),
      ...(this.fechaHasta() === null ? {} : { filtro_fecha_creacion_hasta: this.fechaHasta()! }),
    };
  }

  private escribirUrl(): void {
    this.filtrosUrl.escribir({
      q: this.busqueda().trim(),
      filtro_estado: this.estadoFiltro(),
      filtro_vencidos: this.vencimientoFiltro() === 'vencidos' ? '1' : null,
      filtro_por_vencer: this.vencimientoFiltro() === 'por_vencer' ? '1' : null,
      filtro_con_saldo: this.saldoFiltro() === 'con_saldo' ? '1' : null,
      filtro_fecha_creacion_desde: this.fechaDesde(),
      filtro_fecha_creacion_hasta: this.fechaHasta(),
      sort_field: this.ultimoEvento().sortField,
      sort_order: this.ultimoEvento().sortField === null ? null : this.ultimoEvento().sortOrder === -1 ? 'desc' : 'asc',
    });
  }
}
