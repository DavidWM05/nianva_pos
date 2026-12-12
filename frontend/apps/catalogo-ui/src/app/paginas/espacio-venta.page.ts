import { ChangeDetectionStrategy, Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatTooltip } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { AtajosTecladoComponent } from '@nianva/ui-actions';
import { DineroPipe } from '@nianva/ui-format';
import { MarcaComponent, PageHeaderComponent, PantallaService, SectionComponent, TactilComponent } from '@nianva/ui-layout';
import { ModalComponent } from '@nianva/ui-overlays';

/**
 * UI-21: el marco del espacio de venta (barra de contexto, barra de acciones y total fijo en
 * pantalla angosta) con datos de ejemplo. Usa las mismas clases y la hoja de ui-layout que el TPV
 * de pos (`libs/ui/layout/src/styles/espacio-venta.scss`); el catálogo no copia estilos.
 */
@Component({
  selector: 'cat-espacio-venta-page',
  standalone: true,
  imports: [AtajosTecladoComponent, DineroPipe, MarcaComponent, MatButton, MatFormField, MatInput, MatLabel, MatTooltip, ModalComponent, PageHeaderComponent, RouterLink, SectionComponent, TactilComponent],
  template: `
    <ui-page-header clave="catalogo-espacio-venta" subtitulo="Barra de contexto, barra de acciones y total fijo del TPV" />

    <ui-section titulo="Marco de la venta">
      <div class="espacio-venta" [class.espacio-venta--angosta]="angosta()" uiTactil>
        <header class="espacio-venta__contexto">
          <ui-marca tamano="sm" />
          <dl class="espacio-venta__datos" aria-label="Contexto de la venta">
            <div><dt>Sucursal</dt><dd>Centro</dd></div>
            <div><dt>Terminal</dt><dd>Caja 1</dd></div>
            <div><dt>Cajero</dt><dd>Ana López</dd></div>
            <div><dt>Caja</dt><dd class="espacio-venta__estado-caja espacio-venta__estado-caja--abierta">Caja abierta</dd></div>
          </dl>
        </header>

        <div class="espacio-venta__cuerpo">
          <nav class="espacio-venta__acciones" aria-label="Acciones de venta">
            <button matButton="text" type="button" aria-label="Buscar producto" matTooltip="Buscar producto (F2)" (click)="buscar()">
              <i class="pi pi-search espacio-venta__accion-icono" aria-hidden="true"></i>
              <span class="espacio-venta__accion-texto">Buscar producto</span>
            </button>
            <button matButton="text" type="button" aria-label="Cobrar" matTooltip="Cobrar (F4 / F9)" (click)="cobroAbierto.set(true)">
              <i class="pi pi-money-bill espacio-venta__accion-icono" aria-hidden="true"></i>
              <span class="espacio-venta__accion-texto">Cobrar</span>
            </button>
            <!-- Sin líneas en el carrito de ejemplo: la acción se muestra deshabilitada. -->
            <button matButton="text" type="button" aria-label="Cancelar línea" disabled>
              <i class="pi pi-times espacio-venta__accion-icono" aria-hidden="true"></i>
              <span class="espacio-venta__accion-texto">Cancelar línea</span>
            </button>
            <a matButton="text" routerLink="/report/serie" aria-label="Historial de ventas" matTooltip="Historial de ventas">
              <i class="pi pi-history espacio-venta__accion-icono" aria-hidden="true"></i>
              <span class="espacio-venta__accion-texto">Historial de ventas</span>
            </a>
          </nav>

          <div class="espacio-venta__contenido">
            <div class="venta" [class.venta--angosta]="angosta()">
              <mat-form-field appearance="outline" subscriptSizing="dynamic">
                <mat-label>Producto</mat-label>
                <input #buscador matInput type="text" autocomplete="off" />
              </mat-form-field>
              <footer class="venta__atajos"><ui-atajos-teclado [atajos]="atajos" /></footer>
              <div class="venta__resumen-fijo">
                <span class="venta__total-fijo">Total: {{ total | dinero }}</span>
                <button matButton="filled" type="button" aria-label="Cobrar venta" (click)="cobroAbierto.set(true)">Cobrar</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </ui-section>

    <ui-modal titulo="Cobro de ejemplo" tamano="lg" [visible]="cobroAbierto()" (visibleChange)="cobroAbierto.set($event)">
      <div class="venta__cobro-panel">
        <dl class="venta__cobro-resumen">
          <div><dt>Total</dt><dd>{{ total | dinero }}</dd></div>
          <div><dt>Pagado</dt><dd>{{ total | dinero }}</dd></div>
          <div><dt>Pendiente</dt><dd>{{ 0 | dinero }}</dd></div>
        </dl>
        <div class="venta__cobro-metodos">
          <p>Efectivo aplicado: {{ total | dinero }}</p>
        </div>
      </div>
      <div acciones class="venta__cobro-pie">
        <div class="venta__cobro-efectivo">
          <span>Efectivo recibido: {{ total + 50 | dinero }}</span>
          <dl><div class="venta__cobro-cambio"><dt>Cambio</dt><dd>{{ 50 | dinero }}</dd></div></dl>
        </div>
        <button matButton type="button" (click)="cobroAbierto.set(false)">Cerrar</button>
      </div>
    </ui-modal>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EspacioVentaPage {
  protected readonly angosta = inject(PantallaService).angosta;
  protected readonly cobroAbierto = signal(false);
  protected readonly total = 1250.5;
  protected readonly atajos = [
    { teclas: ['F2'], accion: 'Buscar producto' },
    { teclas: ['F4', 'F9'], accion: 'Cobrar' },
    { teclas: ['Esc'], accion: 'Cancelar línea' },
  ];
  private readonly buscador = viewChild.required<ElementRef<HTMLInputElement>>('buscador');

  protected buscar(): void {
    this.buscador().nativeElement.focus();
  }
}
