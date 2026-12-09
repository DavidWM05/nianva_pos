import { ChangeDetectionStrategy, Component, DestroyRef, Injector, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DOCUMENT } from '@angular/common';
import { ExportacionReportesService } from '@nianva/domain-nucleo';
import { ToastService } from '@nianva/ui-shared';
import { MatButton } from '@angular/material/button';
import { SesionActualService } from '@nianva/domain-sesion';
import { ActivatedRoute, Router } from '@angular/router';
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
  FiltroRangoComponent,
  FiltrosUrlService,
  FiltroAplicado,
  OpcionOrden,
} from '@nianva/ui-data';
import { PageComponent, PageHeaderComponent } from '@nianva/ui-layout';
import { Subject, catchError, finalize, of, switchMap } from 'rxjs';

import { CorteCajaListadoService, type FiltrosCorteCajaListado, type CorteCaja } from '@nianva/domain-tpv';

/**
 * Listado de cortes (UI-09), creado con el generador ui-listado. El detalle se abre
 * desde la accion Ver, nunca al hacer clic en la fila.
 */
@Component({
  selector: 'nucleo-cortes-listado',
  standalone: true,
  imports: [PageHeaderComponent, PageComponent, FilterBarComponent, FiltroBusquedaComponent, FiltroSeleccionComponent, FiltroOrdenComponent, FiltroRangoComponent, TablaComponent, MatButton],
  templateUrl: './cortes-listado.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CortesListadoComponent {
  private readonly servicio = inject(CorteCajaListadoService);
  private readonly router = inject(Router);
  private readonly ruta = inject(ActivatedRoute);

  protected readonly columnas: ColumnaListado<CorteCaja & { conciliacion: string }>[] = [
    { tipo: 'principal', campo: 'folio', encabezado: 'Folio' },
    { tipo: 'texto', campo: 'terminal', encabezado: 'Terminal' },
    { tipo: 'texto', campo: 'cajero', encabezado: 'Cajero' },
    { tipo: 'fechaHora', campo: 'fecha_apertura', encabezado: 'Apertura' },
    { tipo: 'fechaHora', campo: 'fecha_cierre', encabezado: 'Cierre' },
    { tipo: 'dinero', campo: 'total_ventas_sistema', encabezado: 'Total vendido' },
    { tipo: 'dinero', campo: 'diferencia', encabezado: 'Diferencia' },
    { tipo: 'texto', campo: 'conciliacion', encabezado: 'Conciliación' },
    {
      tipo: 'acciones',
      acciones: () => [{ tipo: 'ver' }],
    },
  ];

  private readonly sesion = inject(SesionActualService);
  protected readonly todasSucursales = computed(() => !!this.sesion.sesion()?.permisos.includes('sucursales.todas'));
  protected readonly columnasVisibles = computed(() => this.meta()?.permisos['ver_esperado']
    ? this.columnas
    : this.columnas.filter(({ campo }) => campo !== 'diferencia' && campo !== 'total_ventas_sistema'));
  protected readonly filas = signal<(CorteCaja & { conciliacion: string })[]>([]);
  protected readonly meta = signal<MetaListado | null>(null);
  protected readonly cargando = signal(false);
  protected readonly fallo = signal(false);
  protected readonly exportando = signal(false);
  private readonly injector = inject(Injector);
  private readonly documento = inject(DOCUMENT);
  private readonly destroy = inject(DestroyRef);
  private readonly filtrosUrl = inject(FiltrosUrlService);
  private readonly carga = new Subject<void>();
  private readonly porDefecto: FiltrosCorteCajaListado = { filtro_estado: '' };
  private readonly url = this.filtrosUrl.leer(['sort_field', 'sort_order']);
  protected readonly filtros = signal<FiltrosCorteCajaListado>({
    ...this.porDefecto,
    ...this.filtrosUrl.leer(['q', 'filtro_estado', 'filtro_fecha_operativa_desde', 'filtro_fecha_operativa_hasta', 'filtro_con_diferencia', 'filtro_por_conciliar', 'filtro_terminal_id', 'filtro_usuario_id', 'filtro_sucursal_id']),
  });
  protected readonly busqueda = computed(() => this.filtros().q ?? '');
  protected readonly estados = [
    { label: 'Todos', value: '' },
    { label: 'Cerrada', value: 'cerrada' },
    { label: 'Abierta', value: 'abierta' },
  ];
  protected readonly ordenes: OpcionOrden[] = [
    { label: 'Más recientes', campo: 'fecha_apertura', direccion: 'desc' },
    { label: 'Más antiguos', campo: 'fecha_apertura', direccion: 'asc' },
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
    const estado = aplicados['estado'];
    const opcion = this.estados.find(({ value }) => value === String(estado === true ? 1 : estado === false ? 0 : estado));
    if (opcion) resumen.push({ etiqueta: 'Estado', valor: opcion.label });
    for (const [clave, etiqueta] of [['fecha_operativa_desde', 'Desde'], ['fecha_operativa_hasta', 'Hasta']]) {
      const fecha = aplicados[clave];
      if (typeof fecha === 'string') resumen.push({ etiqueta, valor: fecha });
    }
    return resumen;
  });
  protected readonly hayFiltros = computed(() => {
    const filtros = this.filtros();
    return Object.values(filtros).some(Boolean)
      || filtros.filtro_estado !== '' || this.orden() !== this.ordenInicial;
  });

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
        this.filas.set(respuesta.data.map((corte) => ({
          ...corte,
          conciliacion: corte.estado === 'abierta' ? 'Caja abierta' : corte.por_conciliar ? 'Por conciliar' : 'Sin pendientes',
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
    this.actualizarFiltros({ filtro_estado: estado ?? '' });
  }

  protected cambiarFechas(rango: { desde: string | number | null; hasta: string | number | null }): void {
    this.actualizarFiltros({
      filtro_fecha_operativa_desde: typeof rango.desde === 'string' ? rango.desde : undefined,
      filtro_fecha_operativa_hasta: typeof rango.hasta === 'string' ? rango.hasta : undefined,
    });
  }

  protected alternar(campo: 'filtro_con_diferencia' | 'filtro_por_conciliar'): void {
    this.actualizarFiltros({ [campo]: this.filtros()[campo] ? undefined : '1' });
  }

  protected cambiarReferencia(campo: 'filtro_terminal_id' | 'filtro_usuario_id' | 'filtro_sucursal_id', valor: string): void {
    this.actualizarFiltros({ [campo]: valor.trim() || undefined });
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

  private actualizarFiltros(filtros: FiltrosCorteCajaListado): void {
    this.filtros.update((actuales) => ({ ...actuales, ...filtros }));
    this.aplicar();
  }

  private aplicar(): void {
    this.cambio = { ...this.cambio, page: 1 };
    const { campo, direccion } = this.orden();
    this.filtrosUrl.escribir({ ...this.filtros(), sort_field: campo, sort_order: direccion });
    this.cargar();
  }

  protected exportar(): void {
    if (this.exportando()) return;
    this.exportando.set(true);
    const { campo, direccion } = this.orden();
    const filtros: Record<string, string> = { sort_field: campo, sort_order: direccion };
    for (const [clave, valor] of Object.entries(this.filtros())) {
      if (typeof valor === 'string') filtros[clave] = valor;
    }
    this.injector.get(ExportacionReportesService).descargar('/caja/cortes/csv', filtros).pipe(
      takeUntilDestroyed(this.destroy), finalize(() => this.exportando.set(false)),
    ).subscribe({
      next: ({ body }) => {
        if (!body) return;
        const url = URL.createObjectURL(body);
        const enlace = this.documento.createElement('a');
        enlace.href = url;
        enlace.download = 'cortes-de-caja.csv';
        enlace.click();
        URL.revokeObjectURL(url);
      },
      error: () => this.injector.get(ToastService).error('No se pudo exportar el historial de cortes.'),
    });
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.fallo.set(false);
    this.carga.next();
  }

  protected ejecutar(evento: { fila: CorteCaja; accion: AccionEmitida }): void {
    if (evento.accion.tipo === 'ver' || evento.accion.tipo === 'editar') {
      void this.router.navigate([evento.fila.id], { relativeTo: this.ruta });
    }
  }
}
