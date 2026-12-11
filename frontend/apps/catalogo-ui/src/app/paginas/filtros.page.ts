import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import {
  FiltroAplicado,
  FiltroBusquedaComponent,
  FiltroOrdenComponent,
  FiltroRangoComponent,
  FiltroRelacionComponent,
  FiltroSeleccionComponent,
  FilterBarComponent,
  MetaListado,
  OpcionFiltro,
  OpcionOrden,
} from '@nianva/ui-data';
import { PageHeaderComponent, SectionComponent } from '@nianva/ui-layout';
import { BuscadorEntidad } from '@nianva/ui-shared';
import { of } from 'rxjs';

const ESTADOS: OpcionFiltro[] = [
  { label: 'Solo activos', value: '1' },
  { label: 'Solo inactivos', value: '0' },
  { label: 'Todos', value: '' },
];

const ORDENES: OpcionOrden[] = [
  { label: 'Más recientes', campo: 'created_at', direccion: 'desc' },
  { label: 'Más antiguos', campo: 'created_at', direccion: 'asc' },
  { label: 'Nombre A–Z', campo: 'nombre', direccion: 'asc' },
  { label: 'Precio mayor a menor', campo: 'precio_venta', direccion: 'desc' },
];

@Component({
  selector: 'cat-filtros-page',
  standalone: true,
  imports: [
    FiltroBusquedaComponent,
    FiltroOrdenComponent,
    FiltroRangoComponent,
    FiltroRelacionComponent,
    FiltroSeleccionComponent,
    FilterBarComponent,
    PageHeaderComponent,
    SectionComponent,
  ],
  template: `
    <ui-page-header clave="catalogo-filtros" subtitulo="Búsqueda, selección, relación, rango y orden" />
    <ui-section titulo="Barra de filtros de un listado">
      <ui-filter-bar
        [meta]="meta"
        [hayFiltros]="true"
        [filtrosAplicados]="aplicados()"
        [secundarios]="5"
        (limpiar)="limpiar()"
      >
        <ui-filtro-busqueda
          etiqueta="Buscar por nombre o código"
          placeholder="Nombre o código de barras/SKU..."
          [valor]="busqueda()"
          (cambio)="busqueda.set($event)"
        />
        <ui-filtro-seleccion
          etiqueta="Estado"
          [opciones]="estados"
          [valor]="activo()"
          (cambio)="activo.set($event ?? '')"
        />
        <ui-filtro-relacion
          secundario
          etiqueta="Categoría"
          placeholder="Buscar categoría..."
          [buscador]="buscadorCategoria"
          [valorInicial]="categoriaId()"
          (seleccionado)="categoriaId.set($event)"
        />
        <ui-filtro-relacion
          secundario
          etiqueta="Departamento"
          placeholder="Buscar departamento..."
          [buscador]="buscadorDepartamento"
          [valorInicial]="departamentoId()"
          (seleccionado)="departamentoId.set($event)"
        />
        <ui-filtro-rango
          secundario
          tipo="dinero"
          etiqueta="Precio de venta"
          (cambio)="rangoPrecio.set($event)"
        />
        <ui-filtro-seleccion
          secundario
          etiqueta="Existencia"
          [opciones]="existencias"
          [valor]="existencia()"
          (cambio)="existencia.set($event ?? '')"
        />
        <ui-filtro-orden
          secundario
          [opciones]="ordenes"
          [valor]="orden()"
          (cambio)="orden.set($event.campo + ':' + $event.direccion)"
        />
      </ui-filter-bar>
    </ui-section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FiltrosPage {
  protected readonly estados = ESTADOS;
  protected readonly existencias: OpcionFiltro[] = [
    { label: 'Todos', value: '' },
    { label: 'Con existencia', value: 'con_existencia' },
    { label: 'Agotados', value: 'agotados' },
  ];
  protected readonly ordenes = ORDENES;

  protected readonly busqueda = signal('');
  protected readonly activo = signal('1');
  protected readonly categoriaId = signal<number | null>(3);
  protected readonly departamentoId = signal<number | null>(null);
  protected readonly existencia = signal('');
  protected readonly rangoPrecio = signal<{ desde: number | string | null; hasta: number | string | null }>({
    desde: null,
    hasta: null,
  });
  protected readonly orden = signal('nombre:asc');
  protected readonly meta: MetaListado = {
    total: 32,
    page: 1,
    rows: 25,
    filtros_aplicados: { activo: '1', categoria_id: 3 },
    permisos: {},
  };

  protected readonly buscadorCategoria: BuscadorEntidad = {
    buscar: () => of([{ id: 3, nombre: 'Bebidas' }, { id: 4, nombre: 'Botanas' }]),
    obtener: (id: number) => of({ id, nombre: id === 3 ? 'Bebidas' : 'Botanas' }),
  };
  protected readonly buscadorDepartamento: BuscadorEntidad = {
    buscar: () => of([{ id: 7, nombre: 'Abarrotes' }]),
    obtener: (id: number) => of({ id, nombre: 'Abarrotes' }),
  };

  protected readonly aplicados = computed<FiltroAplicado[]>(() => {
    const filtros: FiltroAplicado[] = [];
    if (this.activo() === '1') filtros.push({ clave: 'activo', etiqueta: 'estado', valor: 'Solo activos' });
    if (this.busqueda().trim()) filtros.push({ etiqueta: 'búsqueda', valor: this.busqueda().trim() });
    if (this.categoriaId() !== null) filtros.push({ etiqueta: 'categoría', valor: 'Bebidas' });
    return filtros;
  });

  protected limpiar(): void {
    this.busqueda.set('');
    this.activo.set('1');
    this.categoriaId.set(null);
    this.departamentoId.set(null);
    this.existencia.set('');
    this.rangoPrecio.set({ desde: null, hasta: null });
    this.orden.set('nombre:asc');
  }
}
