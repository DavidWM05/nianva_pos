import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Bloque con titulo dentro de una pagina (datos generales, direccion,
 * historial...). El espaciado y la tipografia los fija el componente.
 */
@Component({
  selector: 'ui-section',
  standalone: true,
  template: `
    <section class="ui-section">
      @if (nivel() === 3) {
        <h3>{{ titulo() }}</h3>
      } @else {
        <h2>{{ titulo() }}</h2>
      }
      <ng-content />
    </section>
  `,
  styleUrl: './section.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SectionComponent {
  readonly nivel = input<2 | 3>(2);
  readonly titulo = input.required<string>();
}
