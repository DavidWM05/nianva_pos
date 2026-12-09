import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { limitesDe } from '@nianva/api-contrato';
import { FormsModule } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { BtnEnviarComponent } from '@nianva/ui-forms';
import { ModalComponent } from '@nianva/ui-overlays';
import { mensajeError } from '@nianva/ui-shared';
import { AccionEmitida } from '@nianva/ui-actions';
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
import { Subject, catchError, of, switchMap, finalize } from 'rxjs';

import { GastoCategoriaListadoService, type FiltrosGastoCategoriaListado, type GastoCategoria } from '@nianva/domain-tpv';

/**
 * Listado de gasto-categorias (UI-09), creado con el generador ui-listado. El detalle se abre
 * desde la accion Ver, nunca al hacer clic en la fila.
 */
@Component({
  selector: 'nucleo-gasto-categorias-listado',
  standalone: true,
  imports: [PageHeaderComponent, PageComponent, FilterBarComponent, FiltroBusquedaComponent, FiltroSeleccionComponent, FiltroOrdenComponent, TablaComponent, FormsModule, MatButton, BtnEnviarComponent, ModalComponent],
  templateUrl: './gasto-categorias-listado.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GastoCategoriasListadoComponent {
  private readonly servicio = inject(GastoCategoriaListadoService);
  protected readonly limites = limitesDe('/gastos/categorias', 'post');
  protected readonly editar = signal(false);
  protected readonly fila = signal<GastoCategoria | null>(null);
  protected readonly nombre = signal('');
  protected readonly ordenCategoria = signal(0);
  protected readonly activa = signal(true);
  protected readonly enviando = signal(false);
  protected readonly error = signal('');

  protected readonly columnas: ColumnaListado<GastoCategoria>[] = [
    { tipo: 'principal', campo: 'nombre', encabezado: 'Nombre' },
    {
      tipo: 'acciones',
      acciones: (fila) => this.meta()?.permisos?.['editar'] && !fila.es_sistema ? [{ tipo: 'editar' }] : [],
    },
  ];

  protected readonly filas = signal<GastoCategoria[]>([]);
  protected readonly meta = signal<MetaListado | null>(null);
  protected readonly cargando = signal(false);
  protected readonly fallo = signal(false);
  private readonly filtrosUrl = inject(FiltrosUrlService);
  private readonly carga = new Subject<void>();
  private readonly porDefecto: FiltrosGastoCategoriaListado = { filtro_activo: '1' };
  private readonly url = this.filtrosUrl.leer(['sort_field', 'sort_order']);
  protected readonly filtros = signal<FiltrosGastoCategoriaListado>({
    ...this.porDefecto,
    ...this.filtrosUrl.leer(['q', 'filtro_activo']),
  });
  protected readonly busqueda = computed(() => this.filtros().q ?? '');
  protected readonly estados = [
    { label: 'Todos', value: '' },
    { label: 'Solo activos', value: '1' },
    { label: 'Solo inactivos', value: '0' },
  ];
  protected readonly ordenes: OpcionOrden[] = [
    { label: 'Nombre A–Z', campo: 'nombre', direccion: 'asc' },
    { label: 'Nombre Z–A', campo: 'nombre', direccion: 'desc' },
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
    const estado = aplicados['activo'];
    const opcion = this.estados.find(({ value }) => value === String(estado === true ? 1 : estado === false ? 0 : estado));
    if (opcion) resumen.push({ etiqueta: 'Estado', valor: opcion.label });
    return resumen;
  });
  protected readonly hayFiltros = computed(() => {
    const filtros = this.filtros();
    return Boolean(filtros.q)
      || filtros.filtro_activo !== '1' || this.orden() !== this.ordenInicial;
  });
  protected readonly esInactiva = (fila: GastoCategoria) => !fila.activo;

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
    this.actualizarFiltros({ filtro_activo: estado ?? '' });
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

  private actualizarFiltros(filtros: FiltrosGastoCategoriaListado): void {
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

  protected ejecutar(evento: { fila: GastoCategoria; accion: AccionEmitida }): void {
    if (evento.accion.tipo === 'editar') this.abrir(evento.fila);
  }

  protected abrir(fila: GastoCategoria | null): void {
    this.fila.set(fila);
    this.nombre.set(fila?.nombre ?? '');
    this.ordenCategoria.set(fila?.orden ?? 0);
    this.activa.set(fila?.activo ?? true);
    this.error.set('');
    this.editar.set(true);
  }

  protected guardar(): void {
    const nombre = this.nombre().trim();
    if (!nombre || this.enviando()) return;
    this.enviando.set(true);
    this.servicio.guardar(this.fila()?.id ?? null, { nombre, activo: this.activa(), orden: this.ordenCategoria() }).pipe(
      finalize(() => this.enviando.set(false)),
    ).subscribe({
      next: () => {
        this.editar.set(false);
        this.cargar();
      },
      error: (error: unknown) => this.error.set(mensajeError(error, 'No se pudo guardar la categoría.')),
    });
  }
}
