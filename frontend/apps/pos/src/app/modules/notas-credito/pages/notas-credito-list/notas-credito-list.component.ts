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
import { FechaPipe } from '@nianva/ui-format';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { DataTableLazyEvent, EntidadSelectorComponent } from '@nianva/ui-shared';
import { Subject, catchError, debounceTime, of, switchMap } from 'rxjs';

import { BUSCADOR_CLIENTE } from '../../../../core/buscadores-entidad.tokens';
import { FiltrosNotasCredito, NotaCredito, NotaCreditoService } from '@nianva/domain-notas-credito';

/**
 * Solo lectura -- ver el docblock de NotaCreditoService. No hay boton
 * "Nueva nota de credito": se generan unicamente desde una Devolucion con
 * tipo_reembolso = 'nota_credito'.
 *
 * Sin filtro de estado: NotaCreditoController::index() (backend) solo
 * acepta `filtro_cliente_id` -- no hay `filtro_estado`. Filtrarlo del lado
 * del cliente rompería la paginación (el total y las páginas siguientes
 * seguirían contando registros ya filtrados fuera de la vista), así que no
 * se agrega hasta que el backend lo soporte.
 * Correccion (UI19-H6c2b): el backend ya soporta estado, con saldo y vencidas;
 * la pantalla usa esos filtros y los conserva en la URL.
 */
type FilaSaldo = NotaCredito & { clienteTexto: string; venceTexto: string };

const ESTADOS: OpcionFiltro[] = [
  { label: 'Todos', value: '' },
  { label: 'Activas', value: 'activa' },
  { label: 'Usadas parcialmente', value: 'usada_parcial' },
  { label: 'Usadas totalmente', value: 'usada_total' },
  { label: 'Expiradas', value: 'expirada' },
  { label: 'Canceladas', value: 'cancelada' },
];

const SINO: OpcionFiltro[] = [
  { label: 'Todas', value: '' },
  { label: 'Solo con saldo', value: '1' },
];

const VENCIDAS: OpcionFiltro[] = [
  { label: 'Todas', value: '' },
  { label: 'Solo vencidas', value: '1' },
];

const ORDENES: OpcionOrden[] = [
  { label: 'Más recientes', campo: 'created_at', direccion: 'desc' },
  { label: 'Más antiguas', campo: 'created_at', direccion: 'asc' },
];

const CLAVES_URL = [
  'q',
  'filtro_cliente_id',
  'filtro_estado',
  'filtro_con_saldo',
  'filtro_vencidas',
  'sort_field',
  'sort_order',
] as const;

@Component({
  selector: 'nucleo-notas-credito-list',
  standalone: true,
  imports: [
    PageHeaderComponent,
    PageComponent,
    FilterBarComponent,
    FiltroBusquedaComponent,
    EntidadSelectorComponent,
    FiltroSeleccionComponent,
    FiltroOrdenComponent,
    TablaComponent,
  ],
  providers: [FechaPipe],
  templateUrl: './notas-credito-list.component.html',
  styleUrl: './notas-credito-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotasCreditoListComponent {
  private readonly notaCreditoService = inject(NotaCreditoService);
  private readonly router = inject(Router);
  private readonly filtrosUrl = inject(FiltrosUrlService);

  protected readonly buscadorCliente = inject(BUSCADOR_CLIENTE);
  protected readonly estados = ESTADOS;
  protected readonly saldoOpciones = SINO;
  protected readonly vencidasOpciones = VENCIDAS;
  protected readonly ordenes = ORDENES;

  protected readonly notas = signal<NotaCredito[]>([]);
  protected readonly total = signal(0);
  protected readonly loading = signal(false);
  protected readonly busqueda = signal('');
  protected readonly clienteFiltroId = signal<string | null>(null);
  protected readonly clienteNombre = signal<string | null>(null);
  protected readonly estadoFiltro = signal<string | null>(null);
  protected readonly conSaldo = signal(false);
  protected readonly soloVencidas = signal(false);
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
          this.notaCreditoService.listar({ ...evento, filtros: this.parametros() }, this.busqueda()).pipe(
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
          this.notas.set(respuesta.data);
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

  onClienteSeleccionado(clienteId: string | null): void {
    this.clienteFiltroId.set(clienteId);
    if (clienteId === null) {
      this.clienteNombre.set(null);
    } else {
      const peticion = this.buscadorCliente.obtener(clienteId);
      peticion?.subscribe((cliente) => this.clienteNombre.set(cliente.nombre));
    }
    this.cargar({ ...this.ultimoEvento(), first: 0 });
  }

  onEstadoCambio(estado: string | null): void {
    this.estadoFiltro.set(estado === '' || estado === undefined ? null : estado);
    this.cargar({ ...this.ultimoEvento(), first: 0 });
  }

  onConSaldoSeleccion(valor: string | null): void {
    this.conSaldo.set(valor === '1');
    this.cargar({ ...this.ultimoEvento(), first: 0 });
  }

  onVencidasSeleccion(valor: string | null): void {
    this.soloVencidas.set(valor === '1');
    this.cargar({ ...this.ultimoEvento(), first: 0 });
  }

  onOrdenCambio(orden: { campo: string; direccion: 'asc' | 'desc' }): void {
    this.cargar({ ...this.ultimoEvento(), first: 0, sortField: orden.campo, sortOrder: orden.direccion === 'desc' ? -1 : 1 });
  }

  onLazyLoad(evento: DataTableLazyEvent): void {
    this.cargar(evento);
  }

  irADetalle(nota: NotaCredito): void {
    this.router.navigate(['/notas-credito', nota.id]);
  }

  reintentar(): void {
    this.cargar(this.ultimoEvento());
  }

  onCambio(evento: CambioListado): void {
    this.onLazyLoad({
      first: (evento.page - 1) * evento.rows,
      rows: evento.rows,
      sortField: evento.sortField,
      sortOrder: evento.sortOrder === 'asc' ? 1 : evento.sortOrder === 'desc' ? -1 : null,
      filters: {},
    });
  }

  limpiarFiltros(): void {
    this.busqueda.set('');
    this.clienteFiltroId.set(null);
    this.clienteNombre.set(null);
    this.estadoFiltro.set(null);
    this.conSaldo.set(false);
    this.soloVencidas.set(false);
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
  protected readonly estado = computed(() => this.primeraCarga() && this.loading() ? 'cargando' : this.error() ? 'error' : 'listo');
  protected readonly resumenFiltros = computed<FiltroAplicado[]>(() => {
    const filtros: FiltroAplicado[] = [];
    if (this.estadoFiltro() === 'activa') filtros.push({ etiqueta: 'Activas', valor: '' });
    if (this.estadoFiltro() === 'usada_parcial') filtros.push({ etiqueta: 'Usadas parcialmente', valor: '' });
    if (this.estadoFiltro() === 'usada_total') filtros.push({ etiqueta: 'Usadas totalmente', valor: '' });
    if (this.estadoFiltro() === 'expirada') filtros.push({ etiqueta: 'Expiradas', valor: '' });
    if (this.estadoFiltro() === 'cancelada') filtros.push({ etiqueta: 'Canceladas', valor: '' });
    if (this.busqueda().trim()) filtros.push({ etiqueta: 'búsqueda', valor: '«' + this.busqueda().trim() + '»' });
    if (this.clienteFiltroId() !== null) filtros.push({ etiqueta: 'cliente', valor: this.clienteNombre() ?? '#' + this.clienteFiltroId() });
    if (this.conSaldo()) filtros.push({ etiqueta: 'con saldo', valor: '' });
    if (this.soloVencidas()) filtros.push({ etiqueta: 'vencidas', valor: '' });
    return filtros;
  });
  protected readonly hayFiltros = computed(() => this.resumenFiltros().length > 0);
  protected readonly fichaOrden = computed(() =>
    this.ultimoEvento().sortField === null
      ? 'created_at:desc'
      : this.ultimoEvento().sortField + ':' + (this.ultimoEvento().sortOrder === -1 ? 'desc' : 'asc'),
  );
  protected readonly meta = computed<MetaListado>(() => ({
    total: this.total(),
    page: Math.floor(this.ultimoEvento().first / (this.ultimoEvento().rows || 25)) + 1,
    rows: this.ultimoEvento().rows || 25,
    filtros_aplicados: this.filtrosAplicadosBackend(),
    permisos: {},
  }));
  protected readonly filas = computed<FilaSaldo[]>(() =>
    this.notas().map((fila) => ({
      ...fila,
      clienteTexto: fila.cliente?.nombre ?? 'Sin cliente',
      venceTexto: fila.fecha_expiracion ? this.fecha.transform(fila.fecha_expiracion) : 'Sin definir',
    })),
  );
  protected readonly columnas: ColumnaListado<FilaSaldo>[] = [
    { tipo: 'principal', campo: 'clienteTexto', encabezado: 'Cliente' },
    { tipo: 'dinero', campo: 'monto_original', encabezado: 'Monto original' },
    { tipo: 'dinero', campo: 'saldo_disponible', encabezado: 'Saldo disponible' },
    { tipo: 'estado', campo: 'estado', encabezado: 'Estado', entidad: 'notaCredito' },
    { tipo: 'texto', campo: 'venceTexto', encabezado: 'Vence' },
    { tipo: 'fechaHora', campo: 'created_at', encabezado: 'Creada', ordenable: true },
    { tipo: 'acciones', acciones: () => [{ tipo: 'ver' }] },
  ];

  private leerUrl(): void {
    const url = this.filtrosUrl.leer(CLAVES_URL);
    if (url['q'] !== undefined) this.busqueda.set(url['q']);
    if (url['filtro_cliente_id'] !== undefined) {
      const id = url['filtro_cliente_id'];
      this.clienteFiltroId.set(id);
      const peticion = this.buscadorCliente.obtener(id);
      peticion?.subscribe((cliente) => this.clienteNombre.set(cliente.nombre));
    }
    if (url['filtro_estado'] !== undefined) this.estadoFiltro.set(url['filtro_estado'] === '' ? null : url['filtro_estado']);
    if (url['filtro_con_saldo'] === '1') this.conSaldo.set(true);
    if (url['filtro_vencidas'] === '1') this.soloVencidas.set(true);
    if (url['sort_field'] !== undefined) {
      this.ultimoEvento.update((evento) => ({ ...evento, sortField: url['sort_field'], sortOrder: url['sort_order'] === 'desc' ? -1 : 1 }));
    }
  }

  private parametros(): FiltrosNotasCredito {
    return {
      filtro_estado: this.estadoFiltro() ?? '',
      ...(this.clienteFiltroId() === null ? {} : { filtro_cliente_id: this.clienteFiltroId()! }),
      ...(this.conSaldo() ? { filtro_con_saldo: true } : {}),
      ...(this.soloVencidas() ? { filtro_vencidas: true } : {}),
    };
  }

  private escribirUrl(): void {
    this.filtrosUrl.escribir({
      q: this.busqueda().trim(),
      filtro_cliente_id: this.clienteFiltroId(),
      filtro_estado: this.estadoFiltro(),
      filtro_con_saldo: this.conSaldo() ? '1' : null,
      filtro_vencidas: this.soloVencidas() ? '1' : null,
      sort_field: this.ultimoEvento().sortField,
      sort_order: this.ultimoEvento().sortField === null ? null : this.ultimoEvento().sortOrder === -1 ? 'desc' : 'asc',
    });
  }
}
