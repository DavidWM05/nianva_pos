import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconButton } from '@angular/material/button';
import { CantidadPipe, DineroPipe } from '@nianva/ui-format';
import { DatosComponent, PantallaService, TarjetaComponent, TarjetasComponent } from '@nianva/ui-layout';

import { LineaProductoEnCarrito } from './lineas-producto.types';

/**
 * Edicion de las lineas (cantidad y quitar). H5-4 la convertira en el
 * carrito; hoy solo presenta y delega los cambios al almacen.
 */
@Component({
  selector: 'nucleo-editor-lineas-producto',
  standalone: true,
  imports: [FormsModule, MatIconButton, CantidadPipe, DineroPipe, DatosComponent, TarjetasComponent, TarjetaComponent],
  templateUrl: './editor-lineas-producto.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EditorLineasProductoComponent {
  readonly lineas = input.required<LineaProductoEnCarrito[]>();
  protected readonly conDescuento = computed(() => this.lineas().some((linea) => this.tieneDescuento(linea.descuento_aplicado)));
  protected nombreVisible(etiqueta: string): string {
    return etiqueta.replace(/\s*\(Variante #\d+\)/g, '').replace(/Variante #\d+/g, '').trim();
  }
  readonly quitar = output<number>();
  readonly cantidad = output<{ indice: number; cantidad: number }>();

  /** UI-04: en pantalla angosta el carrito es una lista de tarjetas en lugar de la tabla. */
  protected readonly pantalla = inject(PantallaService);

  /** Un descuento de cero (el backend lo manda como "0.00") se muestra como guion. */
  protected tieneDescuento(descuento: string | number | undefined): boolean {
    return descuento !== undefined && Number(descuento) !== 0;
  }
}
