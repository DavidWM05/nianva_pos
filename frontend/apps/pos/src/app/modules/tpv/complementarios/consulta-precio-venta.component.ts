import { ChangeDetectionStrategy, Component, EventEmitter, Injector, Output, computed, inject, model, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { SesionActualService } from '@nianva/domain-sesion';
import { PrecioEscalonService, type PrecioEscalon } from '@nianva/domain-precios';
import { VentaService } from '@nianva/domain-tpv';
import { CampoComponent } from '@nianva/ui-forms';
import { CantidadPipe, DineroPipe } from '@nianva/ui-format';
import { DatosComponent, TactilComponent } from '@nianva/ui-layout';
import { ModalComponent } from '@nianva/ui-overlays';
import { EntidadBuscable, EntidadSelectorComponent } from '@nianva/ui-shared';
import { BUSCADOR_PRODUCTO, BUSCADOR_VARIANTE_DE_PRODUCTO } from '../../../core/buscadores-entidad.tokens';
import { PresentacionBuscable } from '../../../core/buscadores-entidad.tokens';
import type { Subscription } from 'rxjs';
import { LineaProductoEnCarrito } from '../lineas-producto/lineas-producto.types';
import { SelectorPresentacionComponent } from '../selector-presentacion/selector-presentacion.component';
import { VentaEnCursoService } from '../venta-en-curso.service';

@Component({
  selector: 'nucleo-consulta-precio-venta',
  standalone: true,
  imports: [FormsModule, MatButton, CampoComponent, EntidadSelectorComponent, SelectorPresentacionComponent, DatosComponent, ModalComponent, TactilComponent, CantidadPipe, DineroPipe],
  template: `
    <ui-modal titulo="Consulta de precio" tamano="md" [(visible)]="visible">
      <div class="consulta-precio" uiTactil>
        <nucleo-entidad-selector [buscador]="buscadorProducto" [buscadorHijos]="buscadorVariante" label="Producto" labelHijos="Variante" placeholder="Buscar producto por nombre..." [valorInicial]="productoId()" (seleccionado)="onProducto($event)" (hijoSeleccionado)="onVariante($event)" />
        @if (varianteId() !== null) {
          <nucleo-selector-presentacion [varianteId]="varianteId()!" (seleccionado)="onPresentacion($event)" />
        }
        <ui-campo etiqueta="Cantidad"><input type="number" min="1" [ngModel]="cantidad()" (ngModelChange)="onCantidad($event)" /></ui-campo>
        @if (escalones().length > 0) {
          <dl uiDatos>
            <dt>Mayoreo</dt>
            @for (escalon of escalones(); track escalon.cantidad_minima) {
              <dd>Desde {{ escalon.cantidad_minima | cantidad }}: {{ escalon.precio | dinero }}</dd>
            }
          </dl>
        }
        @if (precio() !== null) {
          <dl uiDatos class="consulta-precio__resultado">
            <dt>Precio</dt><dd class="consulta-precio__importe">{{ precio()! | dinero }}</dd>
            <dt>Unidad</dt><dd>{{ presentacion()?.nombre ?? 'Unidad' }}</dd>
            @if (verExistencias() && existencia() !== null) { <dt>Existencia</dt><dd>{{ existencia() }}</dd> }
          </dl>
        }
      </div>
      <div acciones uiTactil>
        <button matButton="filled" type="button" [disabled]="varianteId() === null || precio() === null" (click)="agregar()">Agregar a la venta</button>
      </div>
    </ui-modal>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConsultaPrecioVentaComponent {
  readonly visible = model(false);
  @Output() lineaAgregada = new EventEmitter<LineaProductoEnCarrito>();
  private readonly injector = inject(Injector);
  private consultaEscalones?: Subscription;
  protected readonly escalones = signal<PrecioEscalon[]>([]);
  private readonly ventaService = inject(VentaService);
  private readonly venta = inject(VentaEnCursoService);
  private readonly sesionActual = inject(SesionActualService);
  protected readonly buscadorProducto = inject(BUSCADOR_PRODUCTO);
  protected readonly buscadorVariante = inject(BUSCADOR_VARIANTE_DE_PRODUCTO);
  protected readonly productoId = signal<number | null>(null);
  protected readonly varianteId = signal<number | null>(null);
  protected readonly presentacion = signal<PresentacionBuscable | null>(null);
  protected readonly cantidad = signal(1);
  protected readonly precio = signal<string | null>(null);
  protected readonly existencia = computed(() => this.varianteId() === null ? null : this.variantes().find((v) => v.id === this.varianteId())?.stock_actual ?? null);
  protected readonly verExistencias = computed(() => this.sesionActual.sesion()?.tpv?.mostrar_existencias !== false);
  private readonly variantes = signal<EntidadBuscable[]>([]);

  ngOnDestroy(): void {
    this.consultaEscalones?.unsubscribe();
  }

  onProducto(id: number | null): void {
    this.cargarEscalones(null);
    this.productoId.set(id);
    this.varianteId.set(null);
    this.presentacion.set(null);
    this.variantes.set([]);
    this.precio.set(null);
    if (id !== null) this.buscadorVariante.hijosDe(id).subscribe((variantes) => this.variantes.set(variantes));
  }

  onVariante(id: number | null): void {
    this.varianteId.set(id);
    this.cargarEscalones(id);
    this.presentacion.set(null);
    if (id !== null) this.cotizar();
  }

  onPresentacion(presentacion: PresentacionBuscable | null): void {
    this.presentacion.set(presentacion);
    this.cotizar();
  }

  onCantidad(cantidad: number): void {
    this.cantidad.set(cantidad);
    this.cotizar();
  }

  private cargarEscalones(id: number | null): void {
    this.consultaEscalones?.unsubscribe();
    this.escalones.set([]);
    if (id === null
      || !(this.sesionActual.sesion()?.permisos?.includes('reglas_precio.ver'))
      || !this.sesionActual.concedida('cupones_promociones_mayoreo')) return;

    this.consultaEscalones = this.injector.get(PrecioEscalonService).listar(id).subscribe({
      next: escalones => this.escalones.set(escalones),
      error: () => this.escalones.set([]),
    });
  }

  private cotizar(): void {
    const id = this.varianteId();
    if (id === null) return;
    const presentacionId = this.presentacion()?.id;
    this.ventaService.cotizar([{ variante_id: id, cantidad: this.cantidad(), ...(presentacionId === undefined ? {} : { presentacion_id: presentacionId }) }], { cliente_id: this.venta.clienteId(), lista_precio_id: this.venta.listaPrecioId() }).subscribe({
      next: (cotizacion) => this.precio.set(cotizacion.items[0]?.precio_unitario ?? null),
      error: () => this.precio.set(null),
    });
  }

  protected agregar(): void {
    const id = this.varianteId();
    const precio = this.precio();
    if (id === null || precio === null) return;
    const variante = this.variantes().find((v) => v.id === id);
    const presentacion = this.presentacion();
    this.lineaAgregada.emit({ variante_id: id, ...(presentacion ? { presentacion_id: presentacion.id } : {}), cantidad: this.cantidad(), etiqueta: `${variante?.nombre ?? 'Producto'}${presentacion ? ' - ' + presentacion.nombre : ''}` });
    this.visible.set(false);
  }
}
