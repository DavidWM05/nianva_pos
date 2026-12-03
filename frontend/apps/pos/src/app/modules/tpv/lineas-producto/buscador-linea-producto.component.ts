import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, ViewChild, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { EntidadBuscable, EntidadSelectorComponent, ToastService, mensajeError } from '@nianva/ui-shared';
import { CampoComponent } from '@nianva/ui-forms';
import { CantidadPipe, maximoEnPresentaciones } from '@nianva/ui-format';
import { VentaService } from '@nianva/domain-tpv';

import { BUSCADOR_PRODUCTO, BUSCADOR_VARIANTE_DE_PRODUCTO } from '../../../core/buscadores-entidad.tokens';
import { SelectorPresentacionComponent } from '../selector-presentacion/selector-presentacion.component';
import { PresentacionBuscable } from '../../../core/buscadores-entidad.tokens';
import { LineaProductoEnCarrito } from './lineas-producto.types';

/**
 * Busqueda y captura de una linea (buscador, codigo de barras, variante y
 * cantidad). H5-3 la convertira en el catalogo; aqui no conoce el carrito.
 */
@Component({
  selector: 'nucleo-buscador-linea-producto',
  standalone: true,
  imports: [FormsModule, SelectorPresentacionComponent, EntidadSelectorComponent, MatButton, CampoComponent, CantidadPipe],
  templateUrl: './buscador-linea-producto.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BuscadorLineaProductoComponent {
  @Input() presentacionesHabilitadas = false;
  @Output() agregada = new EventEmitter<LineaProductoEnCarrito>();

  private readonly toast = inject(ToastService);
  private readonly ventaService = inject(VentaService);
  protected readonly buscadorProducto = inject(BUSCADOR_PRODUCTO);
  protected readonly buscadorVarianteDeProducto = inject(BUSCADOR_VARIANTE_DE_PRODUCTO);

  @ViewChild(EntidadSelectorComponent) private selectorProductoRef!: EntidadSelectorComponent;

  readonly productoSeleccionadoId = signal<number | null>(null);
  readonly productoSeleccionadoNombre = signal<string | null>(null);
  readonly varianteSeleccionadaId = signal<number | null>(null);
  readonly variantesDelProductoSeleccionado = signal<EntidadBuscable[]>([]);
  readonly presentacionSeleccionada = signal<PresentacionBuscable | null>(null);
  readonly cantidadNueva = signal(1);

  /** null = variante sin seleccionar o el backend no reporto stock_actual (no bloquea). */
  readonly stockVarianteSeleccionada = computed<number | null>(() => {
    const id = this.varianteSeleccionadaId();
    if (id === null) return null;

    const base = this.variantesDelProductoSeleccionado().find((v) => v.id === id)?.stock_actual;
    return base === undefined ? null : maximoEnPresentaciones(base, this.presentacionSeleccionada()?.factor ?? '1.000');
  });

  readonly cantidadExcedeStock = computed(() => {
    const stock = this.stockVarianteSeleccionada();

    return stock !== null && this.cantidadNueva() > stock;
  });

  onProductoSeleccionado(id: number | null): void {
    this.productoSeleccionadoId.set(id);
    this.varianteSeleccionadaId.set(null);
    this.presentacionSeleccionada.set(null);
    this.variantesDelProductoSeleccionado.set([]);
    this.productoSeleccionadoNombre.set(null);

    if (id === null) return;

    this.buscadorProducto.obtener(id).subscribe((producto) => this.productoSeleccionadoNombre.set(producto.nombre));
    this.buscadorVarianteDeProducto.hijosDe(id).subscribe((variantes) => this.variantesDelProductoSeleccionado.set(variantes));
  }

  onVarianteSeleccionada(id: number | null): void {
    this.varianteSeleccionadaId.set(id);
    this.presentacionSeleccionada.set(null);
  }

  agregarLinea(): void {
    const varianteId = this.varianteSeleccionadaId();
    const cantidad = this.cantidadNueva();
    if (varianteId === null || cantidad <= 0 || this.cantidadExcedeStock()) return;

    const varianteElegida = this.variantesDelProductoSeleccionado().find((v) => v.id === varianteId);
    const presentacion = this.presentacionSeleccionada();
    const etiqueta = `${this.productoSeleccionadoNombre() ?? ''} (${varianteElegida?.nombre ?? ''})${presentacion ? ' - ' + presentacion.nombre : ''}`;

    this.agregada.emit({
      variante_id: varianteId,
      ...(presentacion ? { presentacion_id: presentacion.id } : {}),
      cantidad,
      etiqueta,
      stockDisponible: this.stockVarianteSeleccionada() ?? undefined,
    });
    // UI-17: la pantalla deja de mostrar el producto ya agregado y el foco vuelve a la busqueda,
    // listo para el siguiente producto o el escaner.
    this.limpiar();
    this.cantidadNueva.set(1);
    this.focus();
  }

  escanearCodigo(codigo: string): void {
    if (!this.presentacionesHabilitadas || !codigo.trim()) return;

    this.ventaService.resolverCodigo(codigo.trim()).subscribe({
      next: (dato) => {
        const disponible = maximoEnPresentaciones(dato.stock_actual, dato.factor);
        if (disponible < 1) {
          this.toast.warn('No hay stock suficiente para esta presentacion.');

          return;
        }
        this.agregada.emit({
          variante_id: dato.variante_id,
          ...(dato.presentacion_id === null ? {} : { presentacion_id: dato.presentacion_id }),
          cantidad: 1,
          etiqueta: dato.producto_nombre + (dato.presentacion_nombre ? ' - ' + dato.presentacion_nombre : ''),
          stockDisponible: disponible,
        });
      },
      error: (error) => this.toast.error(mensajeError(error, 'No se encontro el codigo de barras.')),
    });
  }

  focus(): void {
    this.selectorProductoRef?.focus();
  }

  limpiar(): void {
    this.onProductoSeleccionado(null);
    this.selectorProductoRef?.limpiar();
  }

  /**
   * Descarta la seleccion producto/variante/cantidad en curso (todavia no
   * agregada al carrito con "Agregar línea") -- delega el atajo ESC del
   * POS. No toca lineas ya agregadas: cancelar la captura en curso es el
   * gesto esperado ("me equivoqué al escanear, vuelvo a intentar"), borrar
   * una linea ya confirmada es una accion mas destructiva que merece su
   * propio boton explicito (quitarLinea), no una tecla global.
   */
  cancelar(): void {
    // Sin esto el selector seguia mostrando el producto y la variante descartados, con "Agregar
    // línea" deshabilitado y sin explicacion.
    this.limpiar();
    this.cantidadNueva.set(1);
  }
}
