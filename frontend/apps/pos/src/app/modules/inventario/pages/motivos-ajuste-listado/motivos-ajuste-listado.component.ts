import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { BotonCrearComponent, AccionEmitida, type AccionFila } from '@nianva/ui-actions';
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
import { ConfirmDialogService, ToastService, mensajeError } from '@nianva/ui-shared';
import { Subject, catchError, of, switchMap } from 'rxjs';

import {
  MotivoAjusteListadoService,
  MotivoAjusteService,
  type FiltrosMotivoAjusteListado,
  type MotivoAjuste,
} from '@nianva/domain-inventario';

const TIPOS: Record<MotivoAjuste['tipo'], string> = { ajuste: 'Ajuste', merma: 'Merma' };

type FilaMotivo = MotivoAjuste & { tipoTexto: string };

/**
 * Listado de motivos-ajuste (UI-09), creado con el generador ui-listado. El detalle se abre
 * desde la accion Ver, nunca al hacer clic en la fila.
 * D28: catálogo de motivos del movimiento manual; el tipo dice si el kardex lo anota como
 * ajuste o como merma.
 */
@Component({
  selector: 'nucleo-motivos-ajuste-listado',
  standalone: true,
  imports: [PageHeaderComponent, PageComponent, FilterBarComponent, FiltroBusquedaComponent, FiltroSeleccionComponent, FiltroOrdenComponent, TablaComponent, BotonCrearComponent],
  templateUrl: './motivos-ajuste-listado.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MotivosAjusteListadoComponent {
  private readonly servicio = inject(MotivoAjusteListadoService);
  private readonly router = inject(Router);
  private readonly ruta = inject(ActivatedRoute);
  private readonly motivos = inject(MotivoAjusteService);
  private readonly confirmacion = inject(ConfirmDialogService);
  private readonly toast = inject(ToastService);
  private readonly permisos = signal<Record<string, boolean>>({});
  /** Crear, editar y desactivar piden inventario.editar, como en el servidor. */
  protected readonly puedeEditar = computed(() => this.permisos()['editar'] === true);

  protected readonly columnas: ColumnaListado<FilaMotivo>[] = [
    { tipo: 'principal', campo: 'nombre', encabezado: 'Nombre' },
    { tipo: 'texto', campo: 'tipoTexto', encabezado: 'Tipo' },
    {
      tipo: 'acciones',
      acciones: (fila) => {
        const acciones: AccionFila[] = [{ tipo: 'ver' }];
        if (this.puedeEditar()) acciones.push({ tipo: 'editar' });
        // Desactivar o reactivar, con el mismo permiso de edición; reactivar es el PUT con activo en true.
        if (this.puedeEditar()) acciones.push({ tipo: 'estado', activo: fila.activo });
        return acciones;
      },
    },
  ];

  protected readonly filas = signal<FilaMotivo[]>([]);
  protected readonly meta = signal<MetaListado | null>(null);
  protected readonly cargando = signal(false);
  protected readonly fallo = signal(false);
  private readonly filtrosUrl = inject(FiltrosUrlService);
  private readonly carga = new Subject<void>();
  private readonly porDefecto: FiltrosMotivoAjusteListado = { filtro_activo: '1' };
  private readonly url = this.filtrosUrl.leer(['sort_field', 'sort_order']);
  protected readonly filtros = signal<FiltrosMotivoAjusteListado>({
    ...this.porDefecto,
    ...this.filtrosUrl.leer(['q', 'filtro_tipo', 'filtro_activo']),
  });
  protected readonly busqueda = computed(() => this.filtros().q ?? '');
  protected readonly estados = [
    { label: 'Todos', value: '' },
    { label: 'Solo activos', value: '1' },
    { label: 'Solo inactivos', value: '0' },
  ];
  protected readonly tipos = [
    { label: 'Todos', value: '' },
    { label: 'Ajuste', value: 'ajuste' },
    { label: 'Merma', value: 'merma' },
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
    const tipo = aplicados['tipo'];
    if (tipo === 'ajuste' || tipo === 'merma') resumen.push({ etiqueta: 'Tipo', valor: TIPOS[tipo] });
    return resumen;
  });
  protected readonly hayFiltros = computed(() => {
    const filtros = this.filtros();
    return Boolean(filtros.q) || Boolean(filtros.filtro_tipo)
      || filtros.filtro_activo !== '1' || this.orden() !== this.ordenInicial;
  });
  protected readonly esInactiva = (fila: FilaMotivo) => !fila.activo;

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
        this.filas.set(respuesta.data.map((fila) => ({ ...fila, tipoTexto: TIPOS[fila.tipo] })));
        this.permisos.set(respuesta.meta.permisos);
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

  protected cambiarTipo(tipo: string | null): void {
    this.actualizarFiltros({ filtro_tipo: tipo || undefined });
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

  private actualizarFiltros(filtros: FiltrosMotivoAjusteListado): void {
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

  protected ejecutar(evento: { fila: FilaMotivo; accion: AccionEmitida }): void {
    if (evento.accion.tipo === 'ver') {
      void this.router.navigate([evento.fila.id], { relativeTo: this.ruta });
    } else if (evento.accion.tipo === 'editar') {
      void this.router.navigate([evento.fila.id], { relativeTo: this.ruta, queryParams: { editar: 1 } });
    } else if (evento.accion.tipo === 'estado') {
      void (evento.fila.activo ? this.desactivar(evento.fila) : this.reactivar(evento.fila));
    }
  }

  private async reactivar(motivo: FilaMotivo): Promise<void> {
    const confirmado = await this.confirmacion.confirm({
      message: '¿Reactivar el motivo "' + motivo.nombre + '"? Se podrá elegir de nuevo en los movimientos.',
      header: 'Reactivar motivo',
      severity: 'info',
    });
    if (!confirmado) return;
    this.motivos.reactivar(motivo).subscribe({
      next: () => {
        this.toast.success('Motivo reactivado.');
        this.cargar();
      },
      error: (error: unknown) => this.toast.error(mensajeError(error, 'No se pudo reactivar el motivo.')),
    });
  }

  private async desactivar(motivo: FilaMotivo): Promise<void> {
    const confirmado = await this.confirmacion.confirm({
      message: '¿Desactivar el motivo "' + motivo.nombre + '"? Ya no se podrá elegir en los movimientos.',
      header: 'Desactivar motivo',
      severity: 'danger',
    });
    if (!confirmado) return;
    this.motivos.desactivar(motivo.id).subscribe({
      next: () => {
        this.toast.success('Motivo desactivado.');
        this.cargar();
      },
      error: (error: unknown) => this.toast.error(mensajeError(error, 'No se pudo desactivar el motivo.')),
    });
  }
}
