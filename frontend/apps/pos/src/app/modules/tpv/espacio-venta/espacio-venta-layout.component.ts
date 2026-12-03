import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { RouterLink, RouterOutlet } from '@angular/router';
import { SesionActualService } from '@nianva/domain-sesion';
import { PantallaService, TactilComponent } from '@nianva/ui-layout';
import { CajaService } from '@nianva/domain-tpv';

import { AvisosLicenciaComponent } from '../../../shell/avisos-licencia/avisos-licencia.component';
import { MenuUsuarioComponent } from '../../../shell/menu-usuario/menu-usuario.component';
import { AccionesEspacioVentaService } from './acciones-espacio-venta.service';

/**
 * Marco propio de /tpv/venta (UI-21): barra de contexto, barra de acciones
 * vertical y el router-outlet de la venta, fuera del shell administrativo.
 * Las demas rutas de tpv siguen dentro del shell.
 */
@Component({
  selector: 'nucleo-espacio-venta',
  standalone: true,
  imports: [AvisosLicenciaComponent, MatButton, MenuUsuarioComponent, RouterLink, RouterOutlet, TactilComponent],
  templateUrl: './espacio-venta-layout.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EspacioVentaLayoutComponent {
  private readonly sesionActual = inject(SesionActualService);
  private readonly cajaService = inject(CajaService);
  protected readonly acciones = inject(AccionesEspacioVentaService);
  protected readonly angosta = inject(PantallaService).ventaAngosta;

  protected readonly cajaAbierta = signal(false);
  protected readonly sucursal = computed(() => this.sesionActual.sesion()?.sucursal?.nombre ?? 'Sin sucursal');
  protected readonly terminal = computed(() => this.sesionActual.sesion()?.terminal?.nombre ?? 'Sin terminal');
  protected readonly cajero = computed(() => {
    const usuario = this.sesionActual.sesion()?.usuario;
    return usuario ? [usuario.nombre, usuario.apellido].filter(Boolean).join(' ') : 'Sin usuario';
  });

  constructor() {
    this.cajaService.actual().subscribe({
      next: (estado) => this.cajaAbierta.set(estado.sesion !== null),
      error: () => this.cajaAbierta.set(false),
    });
  }

}
