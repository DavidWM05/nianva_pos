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
      <span class="ui-marca__nombre">{{ marca }}</span>
    }
  `,
  styles: [
    `
      :host {
        display: inline-flex;
        align-items: center;
        gap: var(--nv-spacing-2);
        color: var(--nv-primario);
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
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MarcaComponent {
  readonly nombreVisible = input(true);
  readonly tamano = input<'sm' | 'md'>('sm');

  protected readonly marca = MARCA_PRODUCTO;
  protected readonly logo = inject(LOGO_MARCA);
  protected readonly tamanoPx = computed(() => (this.tamano() === 'md' ? 56 : 28));
}
