import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatButton } from '@angular/material/button';

@Component({
  selector: 'ui-empty',
  standalone: true,
  imports: [MatButton],
  template: `
    <div class="ui-empty">
      <i [class]="icono()" aria-hidden="true"></i>
      @if (variante() === 'sin-coincidencias') {
        <p>{{ mensajeSinCoincidencias() }}</p>
        <button matButton="text" type="button" (click)="limpiar.emit()">Limpiar filtros</button>
      } @else {
        <p>{{ mensaje() }}</p>
      }
      <ng-content />
    </div>
  `,
  styleUrl: './empty.component.scss',
  host: { '[class.ui-empty--compacto]': 'compacto()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmptyComponent {
  readonly mensaje = input('No hay resultados.');
  readonly icono = input('pi pi-inbox');
  readonly mensajeSinCoincidencias = input('Ningún resultado coincide con los filtros.');
  readonly variante = input<'inicial' | 'sin-coincidencias'>('inicial');
  readonly compacto = input(false);
  readonly limpiar = output<void>();
}
