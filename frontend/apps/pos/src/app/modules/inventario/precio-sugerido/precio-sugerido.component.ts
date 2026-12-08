import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { AlertComponent } from '@nianva/ui-feedback';
import { DineroPipe } from '@nianva/ui-format';

import { ParametrosPrecioService } from './parametros-precio.service';
import { precioSugerido } from './precio-sugerido';

/**
 * D18: «Precio sugerido: $X para un margen de Y %» y el aviso de precio bajo el costo. Solo
 * informa: no bloquea el guardado. Sin margen objetivo en el negocio no sugiere nada.
 */
@Component({
  selector: 'nucleo-precio-sugerido',
  imports: [AlertComponent, DineroPipe],
  templateUrl: './precio-sugerido.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PrecioSugeridoComponent {
  readonly costo = input<number | null>(null);
  readonly precio = input<number | null>(null);
  /** Tasa del producto; null = la del negocio. */
  readonly tasaIva = input<string | null>(null);
  readonly exento = input(false);

  private readonly negocio = inject(ParametrosPrecioService);
  protected readonly margen = computed(() => this.negocio.parametros().margen);
  protected readonly calculo = computed(() => precioSugerido({
    costo: this.costo(),
    precio: this.precio(),
    margen: this.margen(),
    tasaIva: this.tasaIva() ?? this.negocio.parametros().tasaIva,
    exento: this.exento(),
  }));
}
