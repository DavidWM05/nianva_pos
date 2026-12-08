import { ChangeDetectionStrategy, Component, effect, inject, model, signal } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { CajaActual, CajaService, Gasto, GastoService } from '@nianva/domain-tpv';
import { SkeletonComponent } from '@nianva/ui-feedback';
import { DineroPipe } from '@nianva/ui-format';
import { DatosComponent, TactilComponent } from '@nianva/ui-layout';
import { DrawerComponent } from '@nianva/ui-overlays';

import { MovimientosEfectivoComponent } from './movimientos-efectivo.component';

@Component({
  selector: 'nucleo-panel-caja-venta',
  standalone: true,
  imports: [MatButton, RouterLink, DatosComponent, DrawerComponent, SkeletonComponent, TactilComponent, DineroPipe, MovimientosEfectivoComponent],
  template: `
    <ui-drawer titulo="Caja" [(visible)]="visible">
      <div class="panel-caja" uiTactil>
        @if (cargando()) {
          <ui-skeleton forma="texto" [lineas]="4" etiqueta="Cargando caja" />
        } @else if (error()) {
          <div class="panel-caja__error">
            <p role="alert">No se pudo cargar la caja.</p>
            <button matButton="outlined" type="button" (click)="abrir()">Reintentar</button>
          </div>
        } @else if (estado(); as caja) {
          <h3>Resumen</h3>
          <dl uiDatos>
            <dt>Caja</dt><dd>{{ caja.sesion ? (caja.sesion.folio ?? caja.sesion.id) : 'Sin caja abierta' }}</dd>
            <!-- D25: con el cierre ciego, sin caja.ver_esperado el total de ventas llega null. -->
            @if (caja.sesion && caja.resumen?.total_ventas; as totalVentas) { <dt>Total ventas</dt><dd>{{ totalVentas | dinero }}</dd> }
            @if (caja.sesion) { <dt>Gastos</dt><dd>{{ (caja.resumen?.total_gastos ?? 0) | dinero }}</dd> }
          </dl>
          <!-- UI19-H5-10: gastos y cierre solo existen con una sesión abierta; sin ella, ir a abrirla. -->
          @if (caja.sesion) {
            @defer (on idle) {
              <nucleo-movimientos-efectivo [caja]="caja.sesion.id" [mostrarLista]="false" (cambio)="actualizarResumen()" />
            }
            @if (caja.permisos.gastos_ver) {
              <h3>Gastos de la sesión</h3>
              @if (gastos().length === 0) { <p>No hay gastos registrados.</p> }
              @else { <ul>@for (gasto of gastos(); track gasto.id) { <li>{{ gasto.descripcion }}: {{ gasto.monto | dinero }}</li> }</ul> }
              @if (caja.permisos.gastos_crear) { <a matButton="text" routerLink="/tpv/caja">Registrar gasto en Caja</a> }
            }
            @if (caja.permisos.cerrar) { <a matButton="text" routerLink="/tpv/caja">Ir al cierre de caja</a> }
          } @else if (caja.permisos.abrir) {
            <a matButton="outlined" routerLink="/tpv/caja">Ir a Caja</a>
          }
        }
      </div>
    </ui-drawer>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PanelCajaVentaComponent {
  readonly visible = model(false);
  private readonly cajaService = inject(CajaService);
  private readonly gastoService = inject(GastoService);
  protected readonly estado = signal<CajaActual | null>(null);
  protected readonly gastos = signal<Gasto[]>([]);
  protected readonly cargando = signal(false);
  protected readonly error = signal(false);

  constructor() {
    effect(() => {
      if (this.visible()) this.abrir();
    });
  }

  protected actualizarResumen(): void {
    this.cajaService.actual().subscribe({ next: (estado) => this.estado.set(estado) });
  }

  abrir(): void {
    this.cargando.set(true);
    this.error.set(false);
    this.estado.set(null);
    this.gastos.set([]);
    this.cajaService.actual().subscribe({
      next: (estado) => {
        this.estado.set(estado);
        this.cargando.set(false);
        if (estado.sesion && estado.permisos.gastos_ver) {
          this.gastoService.listar(estado.sesion.id).subscribe({ next: (gastos) => this.gastos.set(gastos) });
        }
      },
      error: () => {
        this.cargando.set(false);
        this.error.set(true);
      },
    });
  }
}
