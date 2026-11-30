import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { BotonCrearComponent, AccionEmitida } from '@nianva/ui-actions';
import {
  CambioListado,
  ColumnaListado,
  FilterBarComponent,
  MetaListado,
  TablaComponent,
  parametrosListado,
} from '@nianva/ui-data';
import { PageComponent, PageHeaderComponent } from '@nianva/ui-layout';
import { SesionActualService } from '@nianva/domain-sesion';
import { CampoComponent } from '@nianva/ui-forms';

import { SucursalAdminService } from '@nianva/domain-administracion';
import { SucursalAdministracion as Sucursal } from '@nianva/domain-administracion';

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
  imports: [PageHeaderComponent, PageComponent, FilterBarComponent, TablaComponent, BotonCrearComponent, CampoComponent],
  templateUrl: './sucursales-listado.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SucursalesListadoComponent {
  private readonly servicio = inject(SucursalAdminService);
  private readonly router = inject(Router);
  private readonly ruta = inject(ActivatedRoute);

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
  protected readonly hayFiltros = computed(() => this.busqueda().trim() !== '' || this.filtroActivo() !== '');
  protected readonly esInactiva = (fila: Sucursal) => !fila.activo;

  private cambio: CambioListado = { page: 1, rows: 25, sortField: null, sortOrder: null };

  constructor() {
    this.cargar();
  }

  /** ui-tabla avisa al paginar u ordenar; la carga inicial ya se hizo en el constructor. */
  protected alCambiar(cambio: CambioListado): void {
    const igual = cambio.page === this.cambio.page
      && cambio.rows === this.cambio.rows
      && cambio.sortField === this.cambio.sortField
      && cambio.sortOrder === this.cambio.sortOrder;

    if (igual && this.meta() !== null) {
      return;
    }

    this.cambio = cambio;
    this.cargar();
  }

  protected buscar(texto: string): void {
    this.busqueda.set(texto);
    this.cambio = { ...this.cambio, page: 1 };
    this.cargar();
  }

  protected cambioPagina(): void {
    this.cambio = { ...this.cambio, page: 1 };
    this.cargar();
  }

  protected limpiar(): void {
    this.busqueda.set('');
    this.filtroActivo.set('');
    this.cambio = { ...this.cambio, page: 1 };
    this.cargar();
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.fallo.set(false);

    this.servicio.listar(parametrosListado(this.cambio, { q: this.busqueda(), filtro_activo: this.filtroActivo() || undefined })).subscribe({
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

  protected ejecutar(evento: { fila: Sucursal; accion: AccionEmitida }): void {
    if (evento.accion.tipo === 'ver' || evento.accion.tipo === 'editar') {
      void this.router.navigate([evento.fila.id], { relativeTo: this.ruta });
    }
    if (evento.accion.tipo === 'estado') {
      void this.router.navigate([evento.fila.id], { relativeTo: this.ruta });
    }
  }
}
