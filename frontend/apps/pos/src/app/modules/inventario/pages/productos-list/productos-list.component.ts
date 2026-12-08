import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  Injector,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { Router, RouterLink } from '@angular/router';
import { BtnEnviarComponent } from '@nianva/ui-forms';
import {
  BotonCrearComponent,
  AccionEmitida,
  AccionFila,
} from '@nianva/ui-actions';
import {
  CambioListado,
  ColumnaListado,
  FilterBarComponent,
  FiltroAplicado,
  FiltroBusquedaComponent,
  FiltroOrdenComponent,
  FiltroRangoComponent,
  FiltroRelacionComponent,
  FiltroSeleccionComponent,
  FiltrosUrlService,
  MetaListado,
  OpcionFiltro,
  OpcionOrden,
  TablaComponent,
} from '@nianva/ui-data';
import { PageComponent, PageHeaderComponent } from '@nianva/ui-layout';
import { DineroPipe } from '@nianva/ui-format';
import {
  BuscadorEntidad,
  ConfirmDialogService,
  DataTableLazyEvent,
  ToastService,
} from '@nianva/ui-shared';
import { Subject, of, switchMap } from 'rxjs';
import {
  FiltrosProductos,
  FormatoCatalogo,
  Producto,
  ProductoService,
  ProductosPermisos,
} from '@nianva/domain-inventario';

import {
  BUSCADOR_CATEGORIA,
  BUSCADOR_DEPARTAMENTO,
} from '../../../../core/buscadores-entidad.tokens';

import { DescargarCatalogoService } from '../../importacion/descargar-catalogo.service';

interface FilaProducto extends Producto {
  categoriaTexto: string;
  estadoTexto: string;
  departamentoTexto: string;
}

const PERMISOS_VACIOS: ProductosPermisos = {
  crear: false,
  editar: false,
  eliminar: false,
};

const CLAVES_URL = [
  'q',
  'filtro_activo',
  'filtro_categoria_id',
  'filtro_departamento_id',
  'filtro_precio_venta_min',
  'filtro_precio_venta_max',
  'filtro_con_existencia',
  'filtro_agotados',
  'sort_field',
  'sort_order',
] as const;

const ESTADOS: OpcionFiltro[] = [
  { label: 'Solo activos', value: '1' },
  { label: 'Solo inactivos', value: '0' },
  { label: 'Todos', value: '' },
];

const EXISTENCIAS: OpcionFiltro[] = [
  { label: 'Todos', value: '' },
  { label: 'Con existencia', value: 'con_existencia' },
  { label: 'Agotados', value: 'agotados' },
];

const ORDENES: OpcionOrden[] = [
  { label: 'Más recientes', campo: 'created_at', direccion: 'desc' },
  { label: 'Más antiguos', campo: 'created_at', direccion: 'asc' },
  { label: 'Nombre A–Z', campo: 'nombre', direccion: 'asc' },
  { label: 'Nombre Z–A', campo: 'nombre', direccion: 'desc' },
  { label: 'Precio menor a mayor', campo: 'precio_venta', direccion: 'asc' },
  { label: 'Precio mayor a menor', campo: 'precio_venta', direccion: 'desc' },
  { label: 'Menor stock', campo: 'stock_total', direccion: 'asc' },
  { label: 'Mayor stock', campo: 'stock_total', direccion: 'desc' },
];

const buscadorVacio: BuscadorEntidad = {
  buscar: () => of([]),
  obtener: (id: number) => of({ id, nombre: `#${id}` }),
};

/**
 * Segundo modulo real conectado al shell, mismo esquema que
 * ClientesListComponent (Crm): input de busqueda propio (no el filtro
 * nativo de DataTableColumn, ver la decision documentada en ese modulo),
 * celdas custom para estado y stock, permisos reaccionando al meta de la
 * respuesta.
 *
 * "Nuevo producto" navega a /inventario/productos/nuevo (vista dedicada,
 * ver ProductoCrearComponent) -- ya no es un modal, producto es una
 * entidad raiz (ver el reporte del punto 1).
 *
 * Corrección H6b: los filtros de la fila de Productos del catálogo viven en
 * la URL y usan las piezas de ui-filter-bar. El estado por defecto es
 * "Solo activos"; los demás listados se migran en H6c.
 */
@Component({
  selector: 'nucleo-productos-list',
  standalone: true,
  imports: [
    BotonCrearComponent,
    BtnEnviarComponent,
    FormsModule,
    MatButton,
    RouterLink,
    FilterBarComponent,
    FiltroBusquedaComponent,
    FiltroOrdenComponent,
    FiltroRangoComponent,
    FiltroRelacionComponent,
    FiltroSeleccionComponent,
    PageComponent,
    PageHeaderComponent,
    TablaComponent,
  ],
  templateUrl: './productos-list.component.html',
  providers: [DineroPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductosListComponent {
  private readonly injector = inject(Injector);
  private readonly destruir = inject(DestroyRef);
  protected readonly formatoExportacion = signal<FormatoCatalogo>('csv');
  protected readonly exportando = signal(false);

  protected exportar(): void {
    if (!this.permisos().editar || this.exportando()) return;
    this.exportando.set(true);
    this.injector.get(DescargarCatalogoService).ejecutar('exportacion', this.formatoExportacion(), this.destruir, () => this.exportando.set(false));
  }

  private readonly productoService = inject(ProductoService);
  private readonly router = inject(Router);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly toast = inject(ToastService);
  private readonly filtrosUrl = inject(FiltrosUrlService);
  private readonly dinero = inject(DineroPipe);

  protected readonly buscadorCategoria =
    inject(BUSCADOR_CATEGORIA, { optional: true }) ?? buscadorVacio;
  protected readonly buscadorDepartamento =
    inject(BUSCADOR_DEPARTAMENTO, { optional: true }) ?? buscadorVacio;

  protected readonly productos = signal<Producto[]>([]);
  protected readonly total = signal(0);
  protected readonly loading = signal(false);
  protected readonly permisos = signal<ProductosPermisos>(PERMISOS_VACIOS);
  protected readonly busqueda = signal('');
  protected readonly primeraCarga = signal(true);
  protected readonly error = signal(false);
  protected readonly estados = ESTADOS;
  protected readonly existencias = EXISTENCIAS;
  protected readonly ordenes = ORDENES;

  protected readonly activo = signal('1');
  protected readonly categoriaId = signal<number | null>(null);
  protected readonly departamentoId = signal<number | null>(null);
  protected readonly categoriaNombre = signal<string | null>(null);
  protected readonly departamentoNombre = signal<string | null>(null);
  protected readonly precioDesde = signal<number | null>(null);
  protected readonly precioHasta = signal<number | null>(null);
  protected readonly existencia = signal<'' | 'con_existencia' | 'agotados'>('');
  private readonly filtrosAplicadosBackend = signal<Record<string, unknown>>({});
  private readonly carga = new Subject<DataTableLazyEvent>();

  private readonly ultimoEvento = signal<DataTableLazyEvent>({
    first: 0,
    rows: 25,
    sortField: null,
    sortOrder: null,
    filters: {},
  });

  protected readonly estado = computed(() =>
    this.primeraCarga() && this.loading()
      ? 'cargando'
      : this.error()
        ? 'error'
        : 'listo',
  );
  protected readonly hayFiltros = computed(() => this.resumenFiltros().length > 0);
  protected readonly resumenFiltros = computed<FiltroAplicado[]>(() => {
    const filtros: FiltroAplicado[] = [];
    if (this.activo() === '1') filtros.push({ etiqueta: 'Solo activos', valor: '' });
    if (this.activo() === '0') filtros.push({ etiqueta: 'Solo inactivos', valor: '' });
    if (this.busqueda().trim()) {
      filtros.push({ etiqueta: 'búsqueda', valor: `«${this.busqueda().trim()}»` });
    }
    if (this.categoriaId() !== null) {
      filtros.push({ etiqueta: 'categoría', valor: this.categoriaNombre() ?? `#${this.categoriaId()}` });
    }
    if (this.departamentoId() !== null) {
      filtros.push({ etiqueta: 'departamento', valor: this.departamentoNombre() ?? `#${this.departamentoId()}` });
    }
    if (this.precioDesde() !== null && this.precioHasta() !== null) {
      filtros.push({
        etiqueta: 'precio',
        valor: `${this.dinero.transform(this.precioDesde())} a ${this.dinero.transform(this.precioHasta())}`,
      });
    } else if (this.precioDesde() !== null) {
      filtros.push({ etiqueta: 'precio desde', valor: this.dinero.transform(this.precioDesde()) });
    } else if (this.precioHasta() !== null) {
      filtros.push({ etiqueta: 'precio hasta', valor: this.dinero.transform(this.precioHasta()) });
    }
    if (this.existencia() === 'con_existencia') filtros.push({ etiqueta: 'con existencia', valor: '' });
    if (this.existencia() === 'agotados') filtros.push({ etiqueta: 'agotados', valor: '' });
    return filtros;
  });
  protected readonly meta = computed<MetaListado>(() => ({
    total: this.total(),
    page:
      Math.floor(this.ultimoEvento().first / (this.ultimoEvento().rows || 25)) +
      1,
    rows: this.ultimoEvento().rows || 25,
    filtros_aplicados: this.filtrosAplicadosBackend(),
    permisos: { ...this.permisos() },
  }));
  protected readonly fichaOrden = computed(() =>
    this.ultimoEvento().sortField === null
      ? 'nombre:asc'
      : `${this.ultimoEvento().sortField}:${this.ultimoEvento().sortOrder === -1 ? 'desc' : 'asc'}`,
  );
  protected readonly filaInactiva = (fila: Producto) => !fila.activo;
  protected readonly filas = computed<FilaProducto[]>(() =>
    this.productos().map((p) => ({
      ...p,
      estadoTexto: p.activo ? 'Activo' : 'Inactivo',
      categoriaTexto: p.categoria?.nombre ?? '—',
      departamentoTexto: p.departamento?.nombre ?? '—',
    })),
  );
  protected readonly columnas: ColumnaListado<FilaProducto>[] = [
    {
      tipo: 'principal',
      campo: 'nombre',
      encabezado: 'Nombre',
      ordenable: true,
    },
    { tipo: 'texto', campo: 'categoriaTexto', encabezado: 'Categoría' },
    { tipo: 'texto', campo: 'departamentoTexto', encabezado: 'Departamento' },
    { tipo: 'texto', campo: 'estadoTexto', encabezado: 'Estado' },
    {
      tipo: 'dinero',
      campo: 'precio_venta',
      encabezado: 'Precio de venta',
      ordenable: true,
    },
    {
      tipo: 'cantidad',
      campo: 'stock_total',
      encabezado: 'Stock',
      ordenable: true,
    },
    {
      tipo: 'acciones',
      acciones: () => {
        const acciones: AccionFila[] = [];
        if (this.permisos().editar) acciones.push({ tipo: 'editar' });
        if (this.permisos().eliminar)
          acciones.push({ tipo: 'estado', activo: true });
        return acciones;
      },
    },
  ];

  constructor() {
    this.leerUrl();
    this.carga
      .pipe(
        switchMap((evento) =>
          this.productoService.listar(
            { ...evento, filtros: this.parametros() },
            this.busqueda(),
          ),
        ),
      )
      .subscribe({
        next: (respuesta) => {
          this.productos.set(respuesta.data);
          this.total.set(respuesta.total);
          this.filtrosAplicadosBackend.set(respuesta.filtrosAplicados ?? {});
          this.permisos.set(respuesta.permisos);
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
    this.busqueda.set(texto);
    this.cargar({ ...this.ultimoEvento(), first: 0 });
  }

  onEstadoCambio(valor: string | null): void {
    this.activo.set(valor ?? '');
    this.cargar({ ...this.ultimoEvento(), first: 0 });
  }

  onCategoriaSeleccionada(id: number | null): void {
    this.categoriaId.set(id);
    if (id === null) {
      this.categoriaNombre.set(null);
    } else {
      this.buscadorCategoria.obtener(id).subscribe((categoria) => this.categoriaNombre.set(categoria.nombre));
    }
    this.cargar({ ...this.ultimoEvento(), first: 0 });
  }

  onDepartamentoSeleccionado(id: number | null): void {
    this.departamentoId.set(id);
    if (id === null) {
      this.departamentoNombre.set(null);
    } else {
      this.buscadorDepartamento.obtener(id).subscribe((departamento) => this.departamentoNombre.set(departamento.nombre));
    }
    this.cargar({ ...this.ultimoEvento(), first: 0 });
  }

  onPrecioCambio(rango: { desde: number | string | null; hasta: number | string | null }): void {
    this.precioDesde.set(rango.desde === null || rango.desde === '' ? null : Number(rango.desde));
    this.precioHasta.set(rango.hasta === null || rango.hasta === '' ? null : Number(rango.hasta));
    this.cargar({ ...this.ultimoEvento(), first: 0 });
  }

  onExistenciaCambio(valor: string | null): void {
    this.existencia.set(valor === 'con_existencia' || valor === 'agotados' ? valor : '');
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

  onCambio(evento: CambioListado): void {
    this.onLazyLoad({
      first: (evento.page - 1) * evento.rows,
      rows: evento.rows,
      sortField: evento.sortField,
      sortOrder:
        evento.sortOrder === 'asc'
          ? 1
          : evento.sortOrder === 'desc'
            ? -1
            : null,
      filters: {},
    });
  }

  limpiarFiltros(): void {
    this.busqueda.set('');
    this.activo.set('1');
    this.categoriaId.set(null);
    this.departamentoId.set(null);
    this.categoriaNombre.set(null);
    this.departamentoNombre.set(null);
    this.precioDesde.set(null);
    this.precioHasta.set(null);
    this.existencia.set('');
    this.ultimoEvento.set({ ...this.ultimoEvento(), first: 0, sortField: null, sortOrder: null });
    this.cargar(this.ultimoEvento());
  }

  reintentar(): void {
    this.cargar(this.ultimoEvento());
  }

  irADetalle(producto: Producto): void {
    this.router.navigate(['/inventario/productos', producto.id]);
  }

  onAccion(fila: Producto, accion: AccionEmitida): void {
    if (accion.tipo === 'editar') this.irADetalle(fila);
    if (accion.tipo === 'estado') void this.onDesactivar(fila);
  }

  async onDesactivar(producto: Producto): Promise<void> {
    const confirmado = await this.confirmDialog.confirm({
      message: `¿Desactivar "${producto.nombre}"? Ya no estará disponible para nuevas ventas.`,
      header: 'Desactivar producto',
      severity: 'danger',
    });

    if (!confirmado) {
      return;
    }

    this.productoService.desactivar(producto.id).subscribe({
      next: () => {
        this.toast.success('Producto desactivado.');
        this.cargar(this.ultimoEvento());
      },
      error: () => this.toast.error('No se pudo desactivar el producto.'),
    });
  }

  private leerUrl(): void {
    const url = this.filtrosUrl.leer(CLAVES_URL);
    if (url['q'] !== undefined) this.busqueda.set(url['q']);
    if (url['filtro_activo'] !== undefined) this.activo.set(url['filtro_activo']);
    const categoriaId = Number(url['filtro_categoria_id']);
    if (Number.isFinite(categoriaId) && categoriaId > 0) {
      this.categoriaId.set(categoriaId);
      this.buscadorCategoria.obtener(categoriaId).subscribe((categoria) => this.categoriaNombre.set(categoria.nombre));
    }
    const departamentoId = Number(url['filtro_departamento_id']);
    if (Number.isFinite(departamentoId) && departamentoId > 0) {
      this.departamentoId.set(departamentoId);
      this.buscadorDepartamento.obtener(departamentoId).subscribe((departamento) => this.departamentoNombre.set(departamento.nombre));
    }
    const precioDesde = Number(url['filtro_precio_venta_min']);
    if (Number.isFinite(precioDesde) && url['filtro_precio_venta_min'] !== undefined) this.precioDesde.set(precioDesde);
    const precioHasta = Number(url['filtro_precio_venta_max']);
    if (Number.isFinite(precioHasta) && url['filtro_precio_venta_max'] !== undefined) this.precioHasta.set(precioHasta);
    if (url['filtro_agotados'] === '1') this.existencia.set('agotados');
    if (url['filtro_con_existencia'] === '1') this.existencia.set('con_existencia');
    if (url['sort_field'] !== undefined) {
      this.ultimoEvento.update((evento) => ({
        ...evento,
        sortField: url['sort_field'],
        sortOrder: url['sort_order'] === 'desc' ? -1 : 1,
      }));
    }
  }

  private parametros(): FiltrosProductos {
    return {
      filtro_activo: this.activo(),
      ...(this.categoriaId() === null ? {} : { filtro_categoria_id: this.categoriaId()! }),
      ...(this.departamentoId() === null ? {} : { filtro_departamento_id: this.departamentoId()! }),
      ...(this.precioDesde() === null ? {} : { filtro_precio_venta_min: this.precioDesde()! }),
      ...(this.precioHasta() === null ? {} : { filtro_precio_venta_max: this.precioHasta()! }),
      ...(this.existencia() === 'con_existencia' ? { filtro_con_existencia: true } : {}),
      ...(this.existencia() === 'agotados' ? { filtro_agotados: true } : {}),
    };
  }

  private escribirUrl(): void {
    this.filtrosUrl.escribir({
      q: this.busqueda().trim(),
      filtro_activo: this.activo(),
      filtro_categoria_id: this.categoriaId(),
      filtro_departamento_id: this.departamentoId(),
      filtro_precio_venta_min: this.precioDesde(),
      filtro_precio_venta_max: this.precioHasta(),
      filtro_con_existencia: this.existencia() === 'con_existencia' ? '1' : null,
      filtro_agotados: this.existencia() === 'agotados' ? '1' : null,
      sort_field: this.ultimoEvento().sortField,
      sort_order:
        this.ultimoEvento().sortField === null
          ? null
          : this.ultimoEvento().sortOrder === -1
            ? 'desc'
            : 'asc',
    });
  }

  private cargar(evento: DataTableLazyEvent): void {
    this.ultimoEvento.set(evento);
    this.loading.set(true);
    this.error.set(false);
    this.escribirUrl();
    this.carga.next(evento);
  }
}
