import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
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
import { mostrarCaducidad } from '../../mostrar-caducidad';
import { PageComponent, PageHeaderComponent } from '@nianva/ui-layout';
import { Subject, catchError, of, switchMap } from 'rxjs';

import { LoteInventarioListadoService, type FiltrosLoteInventarioListado, type LoteInventario } from '@nianva/domain-inventario';

type FilaLote = LoteInventario & { lote: string; caducidad: string };

/**
 * Listado de lotes (UI-09), creado con el generador ui-listado. El detalle se abre
 * desde la accion Ver, nunca al hacer clic en la fila.
 * B3c: el lote se consulta en el listado; su salida se registra desde la variante.
 */
@Component({
  selector: 'nucleo-lotes-listado',
  standalone: true,
  imports: [PageHeaderComponent, PageComponent, FilterBarComponent, FiltroBusquedaComponent, FiltroSeleccionComponent, FiltroOrdenComponent, TablaComponent],
  templateUrl: './lotes-listado.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LotesListadoComponent {
  private readonly servicio = inject(LoteInventarioListadoService);

  protected readonly columnas: ColumnaListado<FilaLote>[] = [
    { tipo: 'principal', campo: 'lote', encabezado: 'Lote' },
    { tipo: 'texto', campo: 'producto_nombre', encabezado: 'Producto' },
    { tipo: 'texto', campo: 'caducidad', encabezado: 'Caducidad' },
    { tipo: 'estado', campo: 'estado_caducidad', encabezado: 'Estado', entidad: 'loteInventario' },
    { tipo: 'cantidad', campo: 'cantidad', encabezado: 'Existencia' },
    { tipo: 'texto', campo: 'sucursal_id', encabezado: 'Sucursal' },
  ];

  protected readonly filas = signal<FilaLote[]>([]);
  protected readonly meta = signal<MetaListado | null>(null);
  protected readonly cargando = signal(false);
  protected readonly fallo = signal(false);
  private readonly filtrosUrl = inject(FiltrosUrlService);
  private readonly carga = new Subject<void>();
  private readonly porDefecto: FiltrosLoteInventarioListado = {};
  private readonly url = this.filtrosUrl.leer(['sort_field', 'sort_order']);
  protected readonly filtros = signal<FiltrosLoteInventarioListado>({
    ...this.porDefecto,
    ...this.filtrosUrl.leer(['q', 'filtro_por_caducar', 'filtro_caducados', 'filtro_incluir_agotados', 'filtro_sucursal_id', 'filtro_producto_id', 'filtro_variante_id']),
  });
  protected readonly busqueda = computed(() => this.filtros().q ?? '');
  protected readonly estados = [
    { label: 'Todos', value: '' },
    { label: 'Por caducar', value: 'por_caducar' },
    { label: 'Caducados', value: 'caducados' },
  ];
  protected readonly estado = computed(() => this.filtros().filtro_por_caducar ? 'por_caducar' : this.filtros().filtro_caducados ? 'caducados' : '');
  protected readonly ordenes: OpcionOrden[] = [
    { label: 'Caducidad más próxima', campo: 'fecha_caducidad', direccion: 'asc' },
    { label: 'Caducidad más lejana', campo: 'fecha_caducidad', direccion: 'desc' },
    { label: 'Código A–Z', campo: 'codigo', direccion: 'asc' },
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
    if (aplicados['caducados']) resumen.push({ etiqueta: 'Estado', valor: 'Caducados' });
    if (aplicados['por_caducar']) resumen.push({ etiqueta: 'Estado', valor: 'Por caducar' });
    for (const [campo, etiqueta] of [['filtro_sucursal_id', 'Sucursal'], ['filtro_producto_id', 'Producto'], ['filtro_variante_id', 'Variante']] as const) {
      const valor = this.filtros()[campo];
      if (valor) resumen.push({ etiqueta, valor });
    }
    if (this.filtros().filtro_incluir_agotados) resumen.push({ etiqueta: 'Existencia', valor: 'Incluye agotados' });
    return resumen;
  });
  protected readonly hayFiltros = computed(() => Object.values(this.filtros()).some(Boolean) || this.orden() !== this.ordenInicial);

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
        this.filas.set(respuesta.data.map(lote => ({
          ...lote,
          lote: lote.codigo ?? 'Sin lote',
          caducidad: mostrarCaducidad(lote),
        })));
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
    this.actualizarFiltros({
      filtro_por_caducar: estado === 'por_caducar' ? '1' : undefined,
      filtro_caducados: estado === 'caducados' ? '1' : undefined,
    });
  }

  protected cambiarFiltro(campo: 'filtro_sucursal_id' | 'filtro_producto_id' | 'filtro_variante_id' | 'filtro_incluir_agotados', valor: string): void {
    this.actualizarFiltros({ [campo]: valor || undefined });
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

  private actualizarFiltros(filtros: FiltrosLoteInventarioListado): void {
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

}
