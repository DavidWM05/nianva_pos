import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { DineroPipe } from '@nianva/ui-format';
import { SkeletonComponent } from '@nianva/ui-feedback';

import { PantallaService } from '../shell/pantalla.service';

export interface FilaTotales {
  etiqueta: string;
  valor: number;
}

/**
 * Totales de un documento (UI-20): filas de etiqueta y valor, un hueco para
 * una fila editable (por ejemplo, el descuento global) y el total destacado.
 *
 *   <ui-totales
 *     totales
 *     [filas]="[{ etiqueta: 'Subtotal', valor: 1200 }, { etiqueta: 'Impuestos', valor: 192 }]"
 *     [total]="1392"
 *   >
 *     <div editable>
 *       <label for="descuento">Descuento global</label>
 *       <input id="descuento" type="number" />
 *     </div>
 *   </ui-totales>
 */
@Component({
  selector: 'ui-totales',
  standalone: true,
  imports: [DineroPipe, SkeletonComponent],
  templateUrl: './totales.component.html',
  styleUrl: './totales.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.ui-totales--derecha]': 'pantalla.desdeLg()',
  },
})
export class TotalesComponent {
  protected readonly pantalla = inject(PantallaService);
  readonly filas = input.required<readonly FilaTotales[]>();
  readonly total = input.required<number>();
  readonly rotulo = input('Total');
  readonly titulo = input('Totales');
  readonly cargando = input(false);
  /** Muestra el hueco de la fila editable; la pantalla lo proyecta solo en edicion. */
  readonly editable = input(false);
}
