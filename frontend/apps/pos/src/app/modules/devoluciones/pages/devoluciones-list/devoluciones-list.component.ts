import { compararDinero } from '@nianva/ui-format';
import { BotonCrearComponent } from '@nianva/ui-actions';
import {
  CambioListado,
  ColumnaListado,
  FiltroAplicado,
  FiltroBusquedaComponent,
  FiltroOrdenComponent,
  FiltroRangoComponent,
  FiltroRelacionComponent,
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
import { BuscadorEntidad, DataTableLazyEvent } from '@nianva/ui-shared';
import { SesionActualService } from '@nianva/domain-sesion';
import { Subject, catchError, debounceTime, of, switchMap } from 'rxjs';

import { Devolucion, DevolucionesPermisos, DevolucionService, FiltrosDevoluciones } from '@nianva/domain-devoluciones';
import { BUSCADOR_SUCURSAL } from '../../../../core/buscadores-entidad.tokens';

type FilaListado = Devolucion & { folioTexto: string; clienteTexto: string; ventaTexto: string; tipoTexto: string; diferenciaTexto: string };

const PERMISOS_VACIOS: DevolucionesPermisos = { crear: false };

const TIPOS: OpcionFiltro[] = [
  { label: 'Todos', value: '' },
  { label: 'Devolución', value: 'devolucion' },
  { label: 'Cambio', value: 'cambio' },
];

const ORDENES: OpcionOrden[] = [
  { label: 'Más recientes', campo: 'fecha', direccion: 'desc' },
  { label: 'Más antiguas', campo: 'fecha', direccion: 'asc' },
];

const CLAVES_URL = ['q', 'filtro_tipo', 'filtro_fecha_desde', 'filtro_fecha_hasta', 'filtro_sucursal_id', 'sort_field', 'sort_order'] as const;

const buscadorVacio: BuscadorEntidad = {
  buscar: () => of([]),
  obtener: (id: number) => of({ id, nombre: '#' + id }),
};

/**
 * Sin buscador de texto (a diferencia de Ventas/Apartados) -- una
 * devolucion no tiene un campo "nombre" util para filtrar, y el volumen
 * esperado no justifica agregar un filtro por venta origen todavia (el
 * backend ya soporta `filtro_venta_id` si hiciera falta despues).
 * "Nueva devolucion/cambio" navega a /devoluciones/nuevo -- mismo
 * tratamiento de pantalla completa que Venta/Apartado, no un modal.
 * Correccion (UI19-H6c3): el backend ya soporta q, tipo, fecha y sucursal;
 * la pantalla los expone en la URL.
 */
@Component({
  selector: 'nucleo-devoluciones-list',
  standalone: true,
  imports: [
    BotonCrearComponent,
    FiltroBusquedaComponent,
    FiltroOrdenComponent,
    FiltroRangoComponent,
    FiltroRelacionComponent,
    FiltroSeleccionComponent,
    FilterBarComponent,
    PageComponent,
    PageHeaderComponent,
    TablaComponent,
  ],
  templateUrl: './devoluciones-list.component.html',
  styleUrl: './devoluciones-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DevolucionesListComponent {
  private readonly router = inject(Router);
  private readonly devolucionService = inject(DevolucionService);
  private readonly filtrosUrl = inject(FiltrosUrlService);
  private readonly sesion = inject(SesionActualService, { optional: true });

  protected readonly buscadorSucursal = inject(BUSCADOR_SUCURSAL, { optional: true }) ?? buscadorVacio;
  protected readonly devoluciones = signal<Devolucion[]>([]);
  protected readonly total = signal(0);
  protected readonly loading = signal(false);
  protected readonly permisos = signal<DevolucionesPermisos>(PERMISOS_VACIOS);
  protected readonly busqueda = signal('');
  protected readonly tipos = TIPOS;
  protected readonly ordenes = ORDENES;
  protected readonly tipoFiltro = signal('');
  protected readonly fechaDesde = signal<string | null>(null);
  protected readonly fechaHasta = signal<string | null>(null);
  protected readonly sucursalId = signal<number | null>(null);
  protected readonly sucursalNombre = signal<string | null>(null);
  protected readonly puedeFiltrarSucursal = computed(() => this.sesion?.visible('sucursales.todas') ?? true);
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
          this.devolucionService.listar({ ...evento, filtros: this.parametros() }, this.busqueda()).pipe(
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
          this.devoluciones.set(respuesta.data);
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

  onTipoCambio(valor: string | null): void {
    this.tipoFiltro.set(valor ?? '');
    this.cargar({ ...this.ultimoEvento(), first: 0 });
  }

  onFechaCambio(rango: { desde: string | number | null; hasta: string | number | null }): void {
    this.fechaDesde.set(rango.desde === null || rango.desde === '' ? null : String(rango.desde));
    this.fechaHasta.set(rango.hasta === null || rango.hasta === '' ? null : String(rango.hasta));
    this.cargar({ ...this.ultimoEvento(), first: 0 });
  }

  onSucursalSeleccionada(id: number | null): void {
    this.sucursalId.set(id);
    if (id === null) {
      this.sucursalNombre.set(null);
    } else {
      this.buscadorSucursal.obtener(id).subscribe((sucursal) => this.sucursalNombre.set(sucursal.nombre));
    }
    this.cargar({ ...this.ultimoEvento(), first: 0 });
  }

  onOrdenCambio(orden: { campo: string; direccion: 'asc' | 'desc' }): void {
    this.cargar({ ...this.ultimoEvento(), first: 0, sortField: orden.campo, sortOrder: orden.direccion === 'desc' ? -1 : 1 });
  }

  onLazyLoad(evento: DataTableLazyEvent): void { this.cargar(evento); }

  /** Quita el signo por texto (no aritmetica) para no perder el formato "120.00" -- negar un string numericamente lo vuelve un Number y pierde los decimales finales. */
  protected montoAbsoluto(diferencia: string): string {
    return diferencia.startsWith('-') ? diferencia.slice(1) : diferencia;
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
    if (this.tipoFiltro() === 'devolucion') filtros.push({ etiqueta: 'Devolución', valor: '' });
    if (this.tipoFiltro() === 'cambio') filtros.push({ etiqueta: 'Cambio', valor: '' });
    if (this.busqueda().trim()) filtros.push({ etiqueta: 'búsqueda', valor: '«' + this.busqueda().trim() + '»' });
    if (this.fechaDesde() !== null) filtros.push({ etiqueta: 'desde', valor: this.fechaDesde()! });
    if (this.fechaHasta() !== null) filtros.push({ etiqueta: 'hasta', valor: this.fechaHasta()! });
    if (this.sucursalId() !== null) filtros.push({ etiqueta: 'sucursal', valor: this.sucursalNombre() ?? '#' + this.sucursalId() });
    return filtros;
  });
  protected readonly hayFiltros = computed(() => this.resumenFiltros().length > 0);
  protected readonly fichaOrden = computed(() => this.ultimoEvento().sortField === null ? 'fecha:desc' : this.ultimoEvento().sortField + ':' + (this.ultimoEvento().sortOrder === -1 ? 'desc' : 'asc'));
  protected readonly meta = computed<MetaListado>(() => ({
    total: this.total(),
    page: Math.floor(this.ultimoEvento().first / (this.ultimoEvento().rows || 25)) + 1,
    rows: this.ultimoEvento().rows || 25,
    filtros_aplicados: this.filtrosAplicadosBackend(),
    permisos: { ...this.permisos() },
  }));
  protected readonly filas = computed<FilaListado[]>(() => this.devoluciones().map(fila => ({ ...fila, folioTexto: fila.folio ?? 'Sin definir', clienteTexto: fila.venta?.cliente_nombre ?? 'Sin definir', ventaTexto: fila.venta?.folio ?? 'Sin definir', tipoTexto: fila.tipo === 'cambio' ? 'Cambio' : 'Devolución', diferenciaTexto: compararDinero(fila.diferencia, 0) < 0 ? 'Reembolso' : compararDinero(fila.diferencia, 0) > 0 ? 'Cobro' : 'Sin diferencia' })));
  protected readonly columnas: ColumnaListado<FilaListado>[] = [{ tipo: 'principal', campo: 'folioTexto', encabezado: 'Folio' }, { tipo: 'texto', campo: 'ventaTexto', encabezado: 'Venta origen' }, { tipo: 'texto', campo: 'clienteTexto', encabezado: 'Cliente' }, { tipo: 'texto', campo: 'tipoTexto', encabezado: 'Tipo' }, { tipo: 'dinero', campo: 'diferencia', encabezado: 'Diferencia' }, { tipo: 'dinero', campo: 'monto_devolucion', encabezado: 'Monto devuelto' }, { tipo: 'texto', campo: 'diferenciaTexto', encabezado: 'Concepto' }, { tipo: 'fechaHora', campo: 'fecha', encabezado: 'Fecha', ordenable: true }, { tipo: 'acciones', acciones: () => [{ tipo: 'ver' }] }];

  limpiarFiltros(): void {
    this.busqueda.set('');
    this.tipoFiltro.set('');
    this.fechaDesde.set(null);
    this.fechaHasta.set(null);
    this.sucursalId.set(null);
    this.sucursalNombre.set(null);
    this.ultimoEvento.set({ ...this.ultimoEvento(), first: 0, sortField: null, sortOrder: null });
    this.cargar(this.ultimoEvento());
  }

  reintentar(): void { this.cargar(this.ultimoEvento()); }
  onCambio(evento: CambioListado): void { this.onLazyLoad({ first: (evento.page - 1) * evento.rows, rows: evento.rows, sortField: evento.sortField, sortOrder: evento.sortOrder === 'asc' ? 1 : evento.sortOrder === 'desc' ? -1 : null, filters: {} }); }
  verFila(fila: Devolucion): void { this.router.navigate(['/devoluciones', fila.id]); }

  private leerUrl(): void {
    const url = this.filtrosUrl.leer(CLAVES_URL);
    if (url['q'] !== undefined) this.busqueda.set(url['q']);
    if (url['filtro_tipo'] !== undefined) this.tipoFiltro.set(url['filtro_tipo']);
    if (url['filtro_fecha_desde'] !== undefined) this.fechaDesde.set(url['filtro_fecha_desde']);
    if (url['filtro_fecha_hasta'] !== undefined) this.fechaHasta.set(url['filtro_fecha_hasta']);
    if (url['filtro_sucursal_id'] !== undefined) {
      const id = Number(url['filtro_sucursal_id']);
      this.sucursalId.set(id);
      this.buscadorSucursal.obtener(id).subscribe((sucursal) => this.sucursalNombre.set(sucursal.nombre));
    }
    if (url['sort_field'] !== undefined) this.ultimoEvento.update((evento) => ({ ...evento, sortField: url['sort_field'], sortOrder: url['sort_order'] === 'desc' ? -1 : 1 }));
  }

  private parametros(): FiltrosDevoluciones {
    return {
      filtro_tipo: this.tipoFiltro(),
      ...(this.fechaDesde() === null ? {} : { filtro_fecha_desde: this.fechaDesde()! }),
      ...(this.fechaHasta() === null ? {} : { filtro_fecha_hasta: this.fechaHasta()! }),
      ...(this.sucursalId() === null ? {} : { filtro_sucursal_id: this.sucursalId()! }),
    };
  }

  private escribirUrl(): void {
    this.filtrosUrl.escribir({
      q: this.busqueda().trim(), filtro_tipo: this.tipoFiltro(), filtro_fecha_desde: this.fechaDesde(), filtro_fecha_hasta: this.fechaHasta(), filtro_sucursal_id: this.sucursalId(),
      sort_field: this.ultimoEvento().sortField, sort_order: this.ultimoEvento().sortField === null ? null : this.ultimoEvento().sortOrder === -1 ? 'desc' : 'asc',
    });
  }
}
