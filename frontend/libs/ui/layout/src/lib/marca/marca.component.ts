import { ChangeDetectionStrategy, Component, InjectionToken, computed, inject, input } from '@angular/core';

import { MARCA_PRODUCTO } from '../navegacion/titulo-desde-registro';

/** Ruta del logo de marca; la app puede sustituirla sin tocar las pantallas. */
export const LOGO_MARCA = new InjectionToken<string>('LOGO_MARCA', {
  factory: () => '/assets/marca/logo-n.webp',
});

/**
 * Marca visible del producto: logo + «Nianva POS». `sm` es el tamaño de la barra lateral
 * (28 px) y `md` el del login (56 px). El nombre técnico «Núcleo» no se pinta aquí.
 */
@Component({
  selector: 'ui-marca',
  standalone: true,
  template: `
    <img
      class="ui-marca__logo"
      [src]="logo"
      [alt]="nombreVisible() ? '' : marca"
      [attr.width]="tamanoPx()"
      [attr.height]="tamanoPx()"
    />
    @if (nombreVisible()) {
      <span class="ui-marca__texto">
        <span class="ui-marca__nombre">{{ marca }}</span>
        @if (detalle(); as texto) {
          <span class="ui-marca__detalle">{{ texto }}</span>
        }
      </span>
    }
  `,
  styles: [
    `
      :host {
        display: inline-flex;
        align-items: center;
        gap: var(--nv-spacing-2);
        color: var(--ui-marca-color, var(--nv-primario));
        font-weight: var(--nv-font-weight-bold);
        font-size: inherit;
      }

      .ui-marca__logo {
        display: block;
        object-fit: contain;
        flex: 0 0 auto;
      }

      .ui-marca__nombre {
        white-space: nowrap;
      }

      /* UI-22: el detalle (el plan en la barra lateral) queda debajo del nombre, alineado con él. */
      .ui-marca__texto {
        display: grid;
        gap: var(--nv-spacing-1);
      }

      .ui-marca__detalle {
        color: var(--ui-marca-detalle-color, var(--nv-texto-suave));
        font-size: var(--nv-font-size-sm);
        font-weight: var(--nv-font-weight-normal);
      }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MarcaComponent {
  readonly nombreVisible = input(true);
  readonly tamano = input<'sm' | 'md'>('sm');
  /** Texto corto debajo del nombre, por ejemplo el plan concedido; solo con el nombre visible. */
  readonly detalle = input<string | null>(null);

  protected readonly marca = MARCA_PRODUCTO;
  protected readonly logo = inject(LOGO_MARCA);
  protected readonly tamanoPx = computed(() => (this.tamano() === 'md' ? 56 : 28));
}
