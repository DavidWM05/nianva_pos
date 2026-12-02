import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { BotonCrearComponent, AccionEmitida } from '@nianva/ui-actions';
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
  parametrosListado,
} from '@nianva/ui-data';
import { PageComponent, PageHeaderComponent } from '@nianva/ui-layout';
import { SesionActualService } from '@nianva/domain-sesion';

import { SucursalAdminService } from '@nianva/domain-administracion';
import { SucursalAdministracion as Sucursal } from '@nianva/domain-administracion';

const ESTADOS: OpcionFiltro[] = [
  { label: 'Todas', value: '' },
  { label: 'Activas', value: '1' },
  { label: 'Inactivas', value: '0' },
];

const ORDENES: OpcionOrden[] = [
  { label: 'Nombre A–Z', campo: 'nombre', direccion: 'asc' },
  { label: 'Nombre Z–A', campo: 'nombre', direccion: 'desc' },
  { label: 'Más recientes', campo: 'created_at', direccion: 'desc' },
  { label: 'Más antiguas', campo: 'created_at', direccion: 'asc' },
];

const CLAVES_URL = ['q', 'filtro_activo', 'sort_field', 'sort_order'] as const;

interface SucursalFila extends Sucursal {
  direccionTexto: string;
  telefonoTexto: string;
  estadoTexto: string;
}

/**
 * Listado de sucursales (UI-09), creado con el generador ui-listado. El detalle se abre
 * desde la accion Ver, nunca al hacer clic en la fila.
 */
@Component({
  selector: 'nucleo-sucursales-listado',
  standalone: true,
  imports: [
    PageHeaderComponent,
    PageComponent,
    FiltroBusquedaComponent,
    FiltroOrdenComponent,
    FiltroSeleccionComponent,
    FilterBarComponent,
    TablaComponent,
    BotonCrearComponent,
  ],
  templateUrl: './sucursales-listado.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SucursalesListadoComponent {
  private readonly servicio = inject(SucursalAdminService);
  private readonly router = inject(Router);
  private readonly ruta = inject(ActivatedRoute);
  private readonly filtrosUrl = inject(FiltrosUrlService);

  protected readonly columnas: ColumnaListado<SucursalFila>[] = [
    { tipo: 'principal', campo: 'nombre', encabezado: 'Nombre', ordenable: true },
    { tipo: 'texto', campo: 'direccionTexto', encabezado: 'Dirección' },
    { tipo: 'texto', campo: 'telefonoTexto', encabezado: 'Teléfono' },
    { tipo: 'texto', campo: 'estadoTexto', encabezado: 'Estado' },
    {
      tipo: 'acciones',
      acciones: (fila) => [{ tipo: 'ver' }, { tipo: 'editar' }, { tipo: 'estado', activo: fila.activo }],
    },
  ];

  protected readonly filas = signal<SucursalFila[]>([]);
  protected readonly meta = signal<MetaListado | null>(null);
  protected readonly cargando = signal(false);
  protected readonly fallo = signal(false);
  protected readonly busqueda = signal('');
  protected readonly filtroActivo = signal('');
  protected readonly estados = ESTADOS;
  protected readonly ordenes = ORDENES;
  protected readonly sesion = inject(SesionActualService);
  protected readonly limite = computed(() => this.sesion.limite('sucursales'));
  protected readonly cuotaLlena = computed(() => { const l = this.limite(); return l !== null && l.uso >= l.maximo; });
  protected readonly motivoNoCrear = computed(() => {
    const motivo = this.sesion.motivoNoDisponible('sucursales.crear', undefined, 'multisucursal');
    if (motivo === 'feature') return 'Tu plan no incluye multisucursal.';
    if (motivo === 'permiso') return 'No tienes permiso para crear sucursales.';
    if (this.cuotaLlena()) return 'Límite de sucursales alcanzado.';
    return null;
  });
  protected readonly resumenFiltros = computed<FiltroAplicado[]>(() => {
    const filtros: FiltroAplicado[] = [];
    if (this.filtroActivo() === '1') filtros.push({ etiqueta: 'Activas', valor: '' });
    if (this.filtroActivo() === '0') filtros.push({ etiqueta: 'Inactivas', valor: '' });
    if (this.busqueda().trim()) filtros.push({ etiqueta: 'búsqueda', valor: '«' + this.busqueda().trim() + '»' });
    return filtros;
  });
  protected readonly hayFiltros = computed(() => this.resumenFiltros().length > 0);
  protected readonly fichaOrden = computed(() =>
    this.cambio().sortField === null
      ? 'nombre:asc'
      : this.cambio().sortField + ':' + (this.cambio().sortOrder === 'desc' ? 'desc' : 'asc'),
  );
  protected readonly esInactiva = (fila: Sucursal) => !fila.activo;

  private readonly cambio = signal<CambioListado>({ page: 1, rows: 25, sortField: null, sortOrder: null });

  constructor() {
    this.leerUrl();
    this.cargar();
  }

  /** ui-tabla avisa al paginar u ordenar; la carga inicial ya se hizo en el constructor. */
  protected alCambiar(cambio: CambioListado): void {
    const actual = this.cambio();
    const igual = cambio.page === actual.page
      && cambio.rows === actual.rows
      && cambio.sortField === actual.sortField
      && cambio.sortOrder === actual.sortOrder;

    if (igual && this.meta() !== null) {
      return;
    }

    this.cambio.set(cambio);
    this.cargar();
  }

  protected buscar(texto: string): void {
    this.busqueda.set(texto);
    this.cambio.update((cambio) => ({ ...cambio, page: 1 }));
    this.cargar();
  }

  protected cambioPagina(): void {
    this.cambio.update((cambio) => ({ ...cambio, page: 1 }));
    this.cargar();
  }

  protected onEstadoCambio(valor: string | null): void {
    this.filtroActivo.set(valor ?? '');
    this.cambioPagina();
  }

  protected onOrdenCambio(orden: { campo: string; direccion: 'asc' | 'desc' }): void {
    this.cambio.update((cambio) => ({ ...cambio, page: 1, sortField: orden.campo, sortOrder: orden.direccion }));
    this.cargar();
  }

  protected limpiar(): void {
    this.busqueda.set('');
    this.filtroActivo.set('');
    this.cambio.update((cambio) => ({ ...cambio, page: 1, sortField: null, sortOrder: null }));
    this.cargar();
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.fallo.set(false);
    this.escribirUrl();

    this.servicio.listar(parametrosListado(this.cambio(), { q: this.busqueda(), filtro_activo: this.filtroActivo() || undefined })).subscribe({
      next: (respuesta) => {
        this.filas.set(
          respuesta.data.map((sucursal) => ({
            ...sucursal,
            direccionTexto: sucursal.direccion ?? 'Sin dirección',
            telefonoTexto: sucursal.telefono ?? 'Sin teléfono',
            estadoTexto: sucursal.activo ? 'Activa' : 'Inactiva',
          })),
        );
        this.meta.set(respuesta.meta);
        this.cargando.set(false);
      },
      error: () => {
        this.cargando.set(false);
        this.fallo.set(true);
      },
    });
  }

  private leerUrl(): void {
    const url = this.filtrosUrl.leer(CLAVES_URL);
    if (url['q'] !== undefined) this.busqueda.set(url['q']);
    if (url['filtro_activo'] !== undefined) this.filtroActivo.set(url['filtro_activo']);
    if (url['sort_field'] !== undefined) {
      this.cambio.update((cambio) => ({
        ...cambio,
        sortField: url['sort_field'],
        sortOrder: url['sort_order'] === 'desc' ? 'desc' : url['sort_order'] === 'asc' ? 'asc' : null,
      }));
    }
  }

  private escribirUrl(): void {
    const cambio = this.cambio();
    this.filtrosUrl.escribir({
      q: this.busqueda().trim(),
      filtro_activo: this.filtroActivo(),
      sort_field: cambio.sortField,
      sort_order: cambio.sortField === null ? null : cambio.sortOrder,
    });
  }

  protected ejecutar(evento: { fila: Sucursal; accion: AccionEmitida }): void {
    if (evento.accion.tipo === 'ver' || evento.accion.tipo === 'editar') {
      void this.router.navigate([evento.fila.id], { relativeTo: this.ruta });
    }
    if (evento.accion.tipo === 'estado') {
      void this.router.navigate([evento.fila.id], { relativeTo: this.ruta });
    }
  }
}
