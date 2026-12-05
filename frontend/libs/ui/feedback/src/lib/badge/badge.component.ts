import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { EntidadConEstado, estadoVisual } from '../estados/registro-estados';

/**
 * Badge de estado (UI-06): la etiqueta, el tono y el icono salen de
 * REGISTRO_ESTADOS, nunca de la pantalla. El estado normal de la entidad no
 * pinta nada.
 *
 *   <ui-badge entidad="venta" [estado]="venta.estado" />
 */
@Component({
  selector: 'ui-badge',
  standalone: true,
  templateUrl: './badge.component.html',
  styleUrl: './badge.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BadgeComponent {
  readonly entidad = input<EntidadConEstado>();
  readonly estado = input('');
  readonly etiquetaInformativa = input<string>();

  protected readonly visual = computed(() => {
    const entidad = this.entidad();
    if (entidad !== undefined) return estadoVisual(entidad, this.estado());
    const etiqueta = this.etiquetaInformativa();
    return etiqueta ? { etiqueta, tono: 'neutro', icono: '' } : null;
  });
}
