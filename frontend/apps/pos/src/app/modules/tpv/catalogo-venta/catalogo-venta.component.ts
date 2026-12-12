import { ChangeDetectionStrategy, Component, computed, inject, input, model, output, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatButtonToggle, MatButtonToggleGroup } from '@angular/material/button-toggle';
import { FiltrosProductos, ProductoService, ProductosPagina } from '@nianva/domain-inventario';
import { Sesion } from '@nianva/domain-sesion';
import { EmptyComponent } from '@nianva/ui-data';
import { AlertComponent, SkeletonComponent } from '@nianva/ui-feedback';
import { CantidadPipe, DineroPipe } from '@nianva/ui-format';
import { CampoComponent, SelectFiltroComponent } from '@nianva/ui-forms';
import { FormActionsComponent, TarjetaComponent, TarjetasComponent } from '@nianva/ui-layout';
import { mensajeError } from '@nianva/ui-shared';
import { catchError, map, of, startWith, switchMap } from 'rxjs';

import { ALTA_RAPIDA_PRODUCTO } from '../../../core/alta-rapida/alta-rapida-producto.token';

export type PresentacionCatalogo = Pick<NonNullable<Sesion['tpv']>,
  'perfil_operativo' | 'vista_catalogo' | 'densidad' | 'mostrar_imagenes' | 'mostrar_sku' | 'mostrar_existencias' | 'atributos_visibles'>;
export type VistaCatalogoVenta = PresentacionCatalogo['vista_catalogo'];

type EstadoCatalogo =
  | { estado: 'cargando' | 'express' }
  | { estado: 'error'; mensaje: string }
  | { estado: 'listo'; pagina: ProductosPagina };

@Component({
  selector: 'nucleo-catalogo-venta',
  imports: [FormsModule, MatButton, MatButtonToggle, MatButtonToggleGroup, EmptyComponent, AlertComponent, SkeletonComponent, DineroPipe, CantidadPipe, CampoComponent, SelectFiltroComponent, FormActionsComponent, TarjetaComponent, TarjetasComponent],
  templateUrl: './catalogo-venta.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CatalogoVentaComponent {
  readonly configuracion = input.required<PresentacionCatalogo>();
  readonly vistaElegida = model<VistaCatalogoVenta | null>(null);
  readonly seleccionado = output<number>();
  readonly buscarEnExpress = output<void>();
  /** D4 (D15): la búsqueda no encontró nada y el usuario quiere darla de alta. */
  readonly altaRapida = output<string>();

  private readonly alta = inject(ALTA_RAPIDA_PRODUCTO, { optional: true });
  protected readonly buscado = computed(() => this.busqueda().trim());
  protected readonly ofrecerAlta = computed(() => this.buscado() !== '' && this.alta?.disponible() === true);

  private readonly productos = inject(ProductoService);
  // B1 entrega la vista inicial. Restringir las vistas requeriría una lista en la configuración (H5-9).
  protected readonly vistas = [
    { value: 'cuadricula', label: 'Cuadrícula' },
    { value: 'lista', label: 'Lista' },
    { value: 'express', label: 'Express' },
  ] as const;
  protected readonly vista = computed(() => this.vistaElegida() ?? this.configuracion().vista_catalogo);
  protected readonly busqueda = signal('');
  protected readonly categoria = signal<number | null>(null);
  protected readonly departamento = signal<number | null>(null);
  protected readonly existencia = signal(false);
  protected readonly primeraFila = signal(0);
  protected readonly filas = 18;
  private readonly intento = signal(0);
  private readonly activos = signal<Partial<Record<VistaCatalogoVenta, number>>>({});
  private readonly imagenesFallidas = signal<ReadonlySet<string>>(new Set());

  protected readonly categorias = toSignal(this.productos.categorias().pipe(
    map((filas) => filas.map(({ id, nombre }) => ({ value: id, label: nombre }))),
    catchError(() => of([])),
  ), { initialValue: [] });
  protected readonly departamentos = toSignal(this.productos.departamentos().pipe(
    map((filas) => filas.map(({ id, nombre }) => ({ value: id, label: nombre }))),
    catchError(() => of([])),
  ), { initialValue: [] });

  private readonly consulta = computed(() => ({
    express: this.vista() === 'express',
    texto: this.busqueda(),
    primeraFila: this.primeraFila(),
    filtros: {
      filtro_categoria_id: this.categoria() ?? undefined,
      filtro_departamento_id: this.departamento() ?? undefined,
      filtro_con_existencia: this.existencia() || undefined,
    } satisfies FiltrosProductos,
    intento: this.intento(),
  }));

  protected readonly resultado = toSignal(toObservable(this.consulta).pipe(
    switchMap(({ express, texto, primeraFila, filtros }) => express ? of<EstadoCatalogo>({ estado: 'express' }) :
      this.productos.listar({ first: primeraFila, rows: this.filas, sortField: null, sortOrder: null, filters: {}, filtros }, texto).pipe(
        map((pagina): EstadoCatalogo => ({ estado: 'listo', pagina })),
        startWith<EstadoCatalogo>({ estado: 'cargando' }),
        catchError((error: unknown) => of<EstadoCatalogo>({
          estado: 'error', mensaje: mensajeError(error, 'No se pudo cargar el catálogo.'),
        })),
      ),
    ),
  ), { initialValue: { estado: 'cargando' } as EstadoCatalogo });

  protected readonly idsVisibles = computed(() => {
    const resultado = this.resultado();
    return resultado.estado === 'listo' ? resultado.pagina.data.map((producto) => producto.id) : [];
  });

  protected activo(id: number, ids: readonly number[]): boolean {
    const activo = this.activos()[this.vista()];
    return id === (activo !== undefined && ids.includes(activo) ? activo : ids[0]);
  }

  protected enfocar(id: number): void {
    this.activos.update((activos) => ({ ...activos, [this.vista()]: id }));
  }

  protected elegir(id: number): void {
    this.enfocar(id);
    this.seleccionado.emit(id);
  }

  protected navegar(
    evento: KeyboardEvent,
    indice: number,
    id: number,
  ): void {
    if (evento.key === 'Enter' || evento.key === ' ') {
      evento.preventDefault();
      this.elegir(id);
      return;
    }

    const grupo = (evento.currentTarget as HTMLElement).closest('[role="grid"]');
    if (!grupo) return;
    const opciones = [...grupo.querySelectorAll<HTMLElement>('[role="gridcell"]')];
    const ultima = opciones.length - 1;
    let destino: number;
    switch (evento.key) {
      case 'Home': destino = 0; break;
      case 'End': destino = ultima; break;
      case 'ArrowLeft': destino = Math.max(0, indice - 1); break;
      case 'ArrowRight': destino = Math.min(ultima, indice + 1); break;
      case 'ArrowUp':
      case 'ArrowDown': {
        const direccion = evento.key === 'ArrowDown' ? 1 : -1;
        destino = this.vista() === 'cuadricula'
          ? this.vecinaVertical(opciones, indice, direccion)
          : Math.max(0, Math.min(ultima, indice + direccion));
        break;
      }
      default: return;
    }

    evento.preventDefault();
    opciones[destino]?.focus();
  }

  protected activarExpress(evento: KeyboardEvent): void {
    if (evento.key !== 'Enter' && evento.key !== ' ') return;
    evento.preventDefault();
    this.buscarEnExpress.emit();
  }

  private vecinaVertical(opciones: HTMLElement[], indice: number, direccion: 1 | -1): number {
    const origen = opciones[indice];
    const filas = [...new Set(opciones.map((opcion) => opcion.offsetTop))];
    const siguienteFila = filas[filas.indexOf(origen.offsetTop) + direccion];
    if (siguienteFila === undefined) return indice;

    const filaOrigen = opciones.filter((opcion) => opcion.offsetTop === origen.offsetTop);
    const filaDestino = opciones.filter((opcion) => opcion.offsetTop === siguienteFila);
    const columna = Math.min(filaOrigen.indexOf(origen), filaDestino.length - 1);
    return opciones.indexOf(filaDestino[columna]);
  }

  protected buscar(texto: string): void {
    this.primeraFila.set(0);
    this.busqueda.set(texto);
  }

  protected filtrar(categoria: number | null, departamento: number | null, existencia: boolean): void {
    this.primeraFila.set(0);
    this.categoria.set(categoria);
    this.departamento.set(departamento);
    this.existencia.set(existencia);
  }

  protected avanzar = (primera: number): number => primera + this.filas;
  protected retroceder = (primera: number): number => Math.max(0, primera - this.filas);

  protected reintentar(): void {
    this.intento.update((valor) => valor + 1);
  }

  protected mostrarImagen(url: string | null): url is string {
    return !!url && this.configuracion().mostrar_imagenes && !this.imagenesFallidas().has(url);
  }

  protected ocultarImagen(url: string): void {
    this.imagenesFallidas.update((visibles) => new Set([...visibles, url]));
  }
}
