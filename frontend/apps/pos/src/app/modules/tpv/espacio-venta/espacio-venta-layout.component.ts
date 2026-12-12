import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatMenu, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { MatTooltip } from '@angular/material/tooltip';
import { RouterLink, RouterOutlet } from '@angular/router';
import { SesionActualService } from '@nianva/domain-sesion';
import { MarcaComponent, PantallaService, TactilComponent } from '@nianva/ui-layout';
import { CajaService } from '@nianva/domain-tpv';
import { BloqueoSesionAccionService } from '../../../auth/bloqueo-sesion-accion.service';

import { AvisosLicenciaComponent } from '../../../shell/avisos-licencia/avisos-licencia.component';
import { MenuUsuarioComponent } from '../../../shell/menu-usuario/menu-usuario.component';
import { AccionesEspacioVentaService } from './acciones-espacio-venta.service';
import { BloqueoAutomaticoService } from './bloqueo-automatico.service';
import { ConsultaPrecioVentaComponent } from '../complementarios/consulta-precio-venta.component';
import { PanelCajaVentaComponent } from '../complementarios/panel-caja-venta.component';
import { LineaProductoEnCarrito } from '../lineas-producto/lineas-producto.types';

type ClaveHerramienta = 'consulta_precio' | 'devoluciones' | 'historial' | 'caja' | 'bloqueo';

interface HerramientaVenta {
  readonly clave: ClaveHerramienta;
  readonly etiqueta: string;
  readonly icono: string;
  readonly ruta?: string;
}

// UI19-H5-10: una sola definición de cada herramienta para la barra y para el menú «Más acciones».
const HERRAMIENTAS: Record<ClaveHerramienta, HerramientaVenta> = {
  consulta_precio: { clave: 'consulta_precio', etiqueta: 'Consulta de precio', icono: 'pi-tag' },
  devoluciones: { clave: 'devoluciones', etiqueta: 'Devoluciones', icono: 'pi-replay', ruta: '/devoluciones' },
  historial: { clave: 'historial', etiqueta: 'Historial', icono: 'pi-receipt', ruta: '/tpv/ventas' },
  caja: { clave: 'caja', etiqueta: 'Caja', icono: 'pi-wallet' },
  bloqueo: { clave: 'bloqueo', etiqueta: 'Bloqueo', icono: 'pi-lock' },
};

function esHerramienta(clave: string): clave is ClaveHerramienta {
  return Object.hasOwn(HERRAMIENTAS, clave);
}

/**
 * Marco propio de /tpv/venta (UI-21): barra de contexto, barra de acciones
 * vertical y el router-outlet de la venta, fuera del shell administrativo.
 * Las demas rutas de tpv siguen dentro del shell.
 */
@Component({
  selector: 'nucleo-espacio-venta',
  standalone: true,
  imports: [AvisosLicenciaComponent, MarcaComponent, MatButton, MatMenu, MatMenuItem, MatMenuTrigger, MatTooltip, MenuUsuarioComponent, RouterLink, RouterOutlet, TactilComponent, ConsultaPrecioVentaComponent, PanelCajaVentaComponent],
  providers: [BloqueoAutomaticoService],
  templateUrl: './espacio-venta-layout.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EspacioVentaLayoutComponent {
  private readonly sesionActual = inject(SesionActualService);
  private readonly cajaService = inject(CajaService);
  private readonly bloqueoAccion = inject(BloqueoSesionAccionService);
  protected readonly acciones = inject(AccionesEspacioVentaService);
  protected readonly angosta = inject(PantallaService).ventaAngosta;

  protected readonly cajaAbierta = signal(false);
  protected readonly consultaAbierta = signal(false);
  protected readonly panelCajaAbierto = signal(false);
  protected readonly herramientas = computed(() => {
    const configuradas = this.sesionActual.sesion()?.tpv?.herramientas ?? [];
    return configuradas
      .filter(esHerramienta)
      .filter((herramienta) => {
        if (herramienta === 'consulta_precio') return this.sesionActual.visible('ventas.crear');
        if (herramienta === 'historial') return this.sesionActual.visible('ventas.ver');
        if (herramienta === 'devoluciones') return this.sesionActual.visible('devoluciones.ver');
        if (herramienta === 'caja') return this.sesionActual.visible('caja.ver');
        return true;
      })
      .map((herramienta) => HERRAMIENTAS[herramienta]);
  });
  protected readonly sucursal = computed(() => this.sesionActual.sesion()?.sucursal?.nombre ?? 'Sin sucursal');
  protected readonly terminal = computed(() => this.sesionActual.sesion()?.terminal?.nombre ?? 'Sin terminal');
  protected readonly cajero = computed(() => {
    const usuario = this.sesionActual.sesion()?.usuario;
    return usuario ? [usuario.nombre, usuario.apellido].filter(Boolean).join(' ') : 'Sin usuario';
  });

  protected usarHerramienta(clave: ClaveHerramienta): void {
    if (clave === 'consulta_precio') this.abrirConsulta();
    else if (clave === 'caja') this.abrirPanelCaja();
    else if (clave === 'bloqueo') this.bloquear();
  }

  protected bloquear(): void {
    this.bloqueoAccion.bloquear();
  }

  protected abrirConsulta(): void {
    this.consultaAbierta.set(true);
  }

  protected abrirPanelCaja(): void {
    this.panelCajaAbierto.set(true);
  }

  protected agregarDesdeConsulta(linea: LineaProductoEnCarrito): void {
    this.acciones.agregarLinea(linea);
  }

  constructor() {
    inject(BloqueoAutomaticoService);
    this.cajaService.actual().subscribe({
      next: (estado) => this.cajaAbierta.set(estado.sesion !== null),
      error: () => this.cajaAbierta.set(false),
    });
  }

}
