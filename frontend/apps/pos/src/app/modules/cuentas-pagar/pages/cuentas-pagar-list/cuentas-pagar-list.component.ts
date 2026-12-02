import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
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
import { CampoComponent, InputDineroComponent } from '@nianva/ui-forms';
import { PageComponent, PageHeaderComponent } from '@nianva/ui-layout';
import { FechaPipe } from '@nianva/ui-format';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { DataTableLazyEvent, BuscadorEntidad } from '@nianva/ui-shared';
import { Subject, catchError, debounceTime, of, switchMap } from 'rxjs';

import { CuentaPagar, CuentaPagarService, FiltrosCuentasPagar } from '@nianva/domain-cuentas-pagar';
import { BUSCADOR_PROVEEDOR } from '../../../../core/buscadores-entidad.tokens';

const ESTADOS: OpcionFiltro[] = [
  { label: 'Pendientes', value: 'pendiente' },
  { label: 'Pagadas', value: 'pagada' },
  { label: 'Anuladas', value: 'anulada' },
  { label: 'Todas', value: '' },
];

const VENCIDAS: OpcionFiltro[] = [
  { label: 'Todas', value: '' },
  { label: 'Solo vencidas', value: '1' },
];

const ORDENES: OpcionOrden[] = [
  { label: 'Más recientes', campo: 'created_at', direccion: 'desc' },
  { label: 'Más antiguas', campo: 'created_at', direccion: 'asc' },
  { label: 'Vencimiento próximo', campo: 'fecha_vencimiento', direccion: 'asc' },
  { label: 'Saldo mayor a menor', campo: 'saldo_pendiente', direccion: 'desc' },
];

const CLAVES_URL = [
  'q',
  'filtro_estado',
  'vencidas',
  'filtro_proveedor_id',
  'filtro_fecha_vencimiento_desde',
  'filtro_fecha_vencimiento_hasta',
  'filtro_saldo_pendiente_min',
  'sort_field',
  'sort_order',
] as const;

const buscadorVacio: BuscadorEntidad = {
  buscar: () => of([]),
  obtener: (id: number) => of({ id, nombre: '#' + id }),
};

type FilaSaldo = CuentaPagar & { proveedorTexto: string; venceTexto: string };

@Component({
  selector: 'nucleo-cuentas-pagar-list',
  standalone: true,
  imports: [
    PageHeaderComponent,
    PageComponent,
    FilterBarComponent,
    FiltroBusquedaComponent,
    FiltroOrdenComponent,
    FiltroRangoComponent,
    FiltroRelacionComponent,
    FiltroSeleccionComponent,
    TablaComponent,
    CampoComponent,
    InputDineroComponent,
    FormsModule,
  ],
  providers: [FechaPipe],
  templateUrl: './cuentas-pagar-list.component.html',
  styleUrl: './cuentas-pagar-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CuentasPagarListComponent {
  private readonly cuentaPagarService = inject(CuentaPagarService);
  private readonly router = inject(Router);
  private readonly filtrosUrl = inject(FiltrosUrlService);

  protected readonly buscadorProveedor =
    inject(BUSCADOR_PROVEEDOR, { optional: true }) ?? buscadorVacio;

  protected readonly estados = ESTADOS;
  protected readonly vencidasOpciones = VENCIDAS;
  protected readonly ordenes = ORDENES;
  protected readonly cuentas = signal<CuentaPagar[]>([]);
  protected readonly total = signal(0);
  protected readonly loading = signal(false);
  protected readonly busqueda = signal('');
  protected readonly estadoFiltro = signal('pendiente');
  protected readonly soloVencidas = signal(false);
  protected readonly fechaDesde = signal<string | null>(null);
  protected readonly fechaHasta = signal<string | null>(null);
  protected readonly saldoMinimo = signal<number | null>(null);
  protected readonly proveedorId = signal<number | null>(null);
  protected readonly proveedorNombre = signal<string | null>(null);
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
          this.cuentaPagarService.listar({ ...evento, filtros: this.parametros() }, this.busqueda()).pipe(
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
          this.cuentas.set(respuesta.data);
          this.total.set(respuesta.total);
          this.filtrosAplicadosBackend.set(respuesta.filtrosAplicados ?? {});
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

  /** Alias conservado para el input anterior de proveedor. */
  onProveedorInput(texto: string): void {
    this.onBuscarInput(texto);
  }

  onEstadoCambio(estado: string | null): void {
    this.estadoFiltro.set(estado ?? '');
    this.cargar({ ...this.ultimoEvento(), first: 0 });
  }

  onVencidasCambio(vencidas: boolean): void {
    this.soloVencidas.set(vencidas);
    this.cargar({ ...this.ultimoEvento(), first: 0 });
  }

  onVencidasSeleccion(valor: string | null): void {
    this.onVencidasCambio(valor === '1');
  }

  onFechaCambio(rango: { desde: string | number | null; hasta: string | number | null }): void {
    this.fechaDesde.set(rango.desde === null || rango.desde === '' ? null : String(rango.desde));
    this.fechaHasta.set(rango.hasta === null || rango.hasta === '' ? null : String(rango.hasta));
    this.cargar({ ...this.ultimoEvento(), first: 0 });
  }

  onSaldoMinimoCambio(valor: string | number | null): void {
    this.saldoMinimo.set(valor === null || valor === '' ? null : Number(valor));
    this.cargar({ ...this.ultimoEvento(), first: 0 });
  }

  onProveedorSeleccionado(id: number | null): void {
    this.proveedorId.set(id);
    if (id === null) {
      this.proveedorNombre.set(null);
    } else {
      this.buscadorProveedor.obtener(id).subscribe((proveedor) => this.proveedorNombre.set(proveedor.nombre));
    }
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

  irADetalle(cuenta: CuentaPagar): void {
    this.router.navigate(['/cuentas-pagar', cuenta.id]);
  }

  reintentar(): void {
    this.cargar(this.ultimoEvento());
  }

  onCambio(evento: CambioListado): void {
    this.onLazyLoad({
      first: (evento.page - 1) * evento.rows,
      rows: evento.rows,
      sortField: evento.sortField === 'venceTexto' ? 'fecha_vencimiento' : evento.sortField,
      sortOrder: evento.sortOrder === 'asc' ? 1 : evento.sortOrder === 'desc' ? -1 : null,
      filters: {},
    });
  }

  limpiarFiltros(): void {
    this.busqueda.set('');
    this.estadoFiltro.set('pendiente');
    this.soloVencidas.set(false);
    this.fechaDesde.set(null);
    this.fechaHasta.set(null);
    this.saldoMinimo.set(null);
    this.proveedorId.set(null);
    this.proveedorNombre.set(null);
    this.ultimoEvento.set({ ...this.ultimoEvento(), first: 0, sortField: null, sortOrder: null });
    this.cargar(this.ultimoEvento());
  }

  private cargar(evento: DataTableLazyEvent): void {
    this.ultimoEvento.set(evento);
    this.loading.set(true);
    this.error.set(false);
    this.escribirUrl();
    this.carga.next(evento);
  }

  private readonly fecha = inject(FechaPipe);
  protected readonly primeraCarga = signal(true);
  protected readonly error = signal(false);
  protected readonly estado = computed(() =>
    this.primeraCarga() && this.loading()
      ? 'cargando'
      : this.error()
        ? 'error'
        : 'listo',
  );
  protected readonly meta = computed<MetaListado>(() => ({
    total: this.total(),
    page: Math.floor(this.ultimoEvento().first / (this.ultimoEvento().rows || 25)) + 1,
    rows: this.ultimoEvento().rows || 25,
    filtros_aplicados: this.filtrosAplicadosBackend(),
    permisos: {},
  }));
  protected readonly resumenFiltros = computed<FiltroAplicado[]>(() => {
    const filtros: FiltroAplicado[] = [];
    if (this.estadoFiltro() === 'pendiente') filtros.push({ etiqueta: 'Pendientes', valor: '' });
    if (this.estadoFiltro() === 'pagada') filtros.push({ etiqueta: 'Pagadas', valor: '' });
    if (this.estadoFiltro() === 'anulada') filtros.push({ etiqueta: 'Anuladas', valor: '' });
    if (this.busqueda().trim()) filtros.push({ etiqueta: 'búsqueda', valor: '«' + this.busqueda().trim() + '»' });
    if (this.soloVencidas()) filtros.push({ etiqueta: 'solo vencidas', valor: '' });
    if (this.fechaDesde() !== null) filtros.push({ etiqueta: 'vence desde', valor: this.fechaDesde()! });
    if (this.fechaHasta() !== null) filtros.push({ etiqueta: 'vence hasta', valor: this.fechaHasta()! });
    if (this.saldoMinimo() !== null) filtros.push({ etiqueta: 'saldo mínimo', valor: this.saldoMinimo()!.toString() });
    if (this.proveedorId() !== null) filtros.push({ etiqueta: 'proveedor', valor: this.proveedorNombre() ?? '#' + this.proveedorId() });
    return filtros;
  });
  protected readonly hayFiltros = computed(() => this.resumenFiltros().length > 0);
  protected readonly fichaOrden = computed(() =>
    this.ultimoEvento().sortField === null
      ? 'created_at:desc'
      : this.ultimoEvento().sortField + ':' + (this.ultimoEvento().sortOrder === -1 ? 'desc' : 'asc'),
  );
  protected readonly filas = computed<FilaSaldo[]>(() =>
    this.cuentas().map((fila) => ({
      ...fila,
      proveedorTexto: fila.proveedor?.razon_social ?? 'Sin proveedor',
      venceTexto: fila.fecha_vencimiento ? this.fecha.transform(fila.fecha_vencimiento) : 'Sin definir',
    })),
  );
  protected readonly columnas: ColumnaListado<FilaSaldo>[] = [
    { tipo: 'principal', campo: 'proveedorTexto', encabezado: 'Proveedor' },
    { tipo: 'dinero', campo: 'monto_total', encabezado: 'Monto total' },
    { tipo: 'dinero', campo: 'saldo_pendiente', encabezado: 'Saldo pendiente' },
    { tipo: 'estado', campo: 'estado', encabezado: 'Estado', entidad: 'cuentaPagar' },
    { tipo: 'texto', campo: 'venceTexto', encabezado: 'Vence', ordenable: true },
    { tipo: 'acciones', acciones: () => [{ tipo: 'ver' }] },
  ];

  private leerUrl(): void {
    const url = this.filtrosUrl.leer(CLAVES_URL);
    if (url['q'] !== undefined) this.busqueda.set(url['q']);
    if (url['filtro_estado'] !== undefined) this.estadoFiltro.set(url['filtro_estado']);
    if (url['vencidas'] === '1') this.soloVencidas.set(true);
    if (url['filtro_proveedor_id'] !== undefined) {
      const id = Number(url['filtro_proveedor_id']);
      this.proveedorId.set(id);
      this.buscadorProveedor.obtener(id).subscribe((proveedor) => this.proveedorNombre.set(proveedor.nombre));
    }
    if (url['filtro_fecha_vencimiento_desde'] !== undefined) this.fechaDesde.set(url['filtro_fecha_vencimiento_desde']);
    if (url['filtro_fecha_vencimiento_hasta'] !== undefined) this.fechaHasta.set(url['filtro_fecha_vencimiento_hasta']);
    if (url['filtro_saldo_pendiente_min'] !== undefined) this.saldoMinimo.set(Number(url['filtro_saldo_pendiente_min']));
    if (url['sort_field'] !== undefined) {
      this.ultimoEvento.update((evento) => ({
        ...evento,
        sortField: url['sort_field'],
        sortOrder: url['sort_order'] === 'desc' ? -1 : 1,
      }));
    }
  }

  private parametros(): FiltrosCuentasPagar {
    return {
      filtro_estado: this.estadoFiltro(),
      ...(this.soloVencidas() ? { vencidas: true } : {}),
      ...(this.proveedorId() === null ? {} : { filtro_proveedor_id: this.proveedorId()! }),
      ...(this.fechaDesde() === null ? {} : { filtro_fecha_vencimiento_desde: this.fechaDesde()! }),
      ...(this.fechaHasta() === null ? {} : { filtro_fecha_vencimiento_hasta: this.fechaHasta()! }),
      ...(this.saldoMinimo() === null ? {} : { filtro_saldo_pendiente_min: this.saldoMinimo()! }),
    };
  }

  private escribirUrl(): void {
    this.filtrosUrl.escribir({
      q: this.busqueda().trim(),
      filtro_estado: this.estadoFiltro(),
      vencidas: this.soloVencidas() ? '1' : null,
      filtro_proveedor_id: this.proveedorId(),
      filtro_fecha_vencimiento_desde: this.fechaDesde(),
      filtro_fecha_vencimiento_hasta: this.fechaHasta(),
      filtro_saldo_pendiente_min: this.saldoMinimo(),
      sort_field: this.ultimoEvento().sortField,
      sort_order: this.ultimoEvento().sortField === null ? null : this.ultimoEvento().sortOrder === -1 ? 'desc' : 'asc',
    });
  }
}
