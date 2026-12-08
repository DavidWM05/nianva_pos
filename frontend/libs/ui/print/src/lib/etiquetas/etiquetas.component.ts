import { ChangeDetectionStrategy, Component, computed, input, ViewEncapsulation } from '@angular/core';
import { DineroPipe } from '@nianva/ui-format';

import { CodigoBarrasComponent } from './codigo-barras.component';
import { EtiquetaInventario, FormatoEtiquetas } from './etiquetas';
import { ESTILOS_ETIQUETAS } from './estilos-etiquetas';

@Component({
  selector: 'ui-etiquetas',
  standalone: true,
  imports: [CodigoBarrasComponent, DineroPipe],
  styles: [ESTILOS_ETIQUETAS],
  encapsulation: ViewEncapsulation.None,
  template: `
    <div class="ui-etiquetas" [class.ui-etiquetas--termica]="formato() === 'termica'">
      @for (pagina of hojas(); track $index) {
        <div class="ui-etiquetas__hoja">
          @for (etiqueta of pagina; track $index) {
            <article class="ui-etiquetas__etiqueta">
              <strong>{{ etiqueta.nombre }}</strong>
              @if (etiqueta.precio !== null && etiqueta.precio !== undefined) { <span>{{ etiqueta.precio | dinero }}</span> }
              @if (etiqueta.mayoreo; as mayoreo) {
                <span>Desde {{ mayoreo.desde }}: {{ mayoreo.precio | dinero }}</span>
              }
              @if (etiqueta.codigo; as codigo) { <ui-codigo-barras [codigo]="codigo" /> }
            </article>
          }
        </div>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EtiquetasComponent {
  readonly formato = input.required<FormatoEtiquetas>();
  readonly paginas = input.required<readonly (readonly EtiquetaInventario[])[]>();

  protected readonly hojas = computed(() => this.formato() === 'termica'
    ? this.paginas().flatMap((pagina) => pagina.map((etiqueta) => [etiqueta]))
    : this.paginas());
}
