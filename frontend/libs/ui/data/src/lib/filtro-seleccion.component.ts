import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CampoComponent, SelectFiltroComponent } from '@nianva/ui-forms';

import { OpcionFiltro } from './filtros.types';

/** Seleccion simple (estado, tipo, alcance) dentro de la barra de filtros. */
@Component({
  selector: 'ui-filtro-seleccion',
  standalone: true,
  imports: [CampoComponent, FormsModule, SelectFiltroComponent],
  template: `
    <ui-campo [etiqueta]="etiqueta()">
      <ui-select-filtro
        [opciones]="opciones()"
        [todas]="false"
        [ariaLabel]="etiqueta()"
        [ngModel]="valor()"
        (ngModelChange)="onCambio($event)"
      />
    </ui-campo>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FiltroSeleccionComponent {
  readonly etiqueta = input('Filtro');
  readonly placeholder = input('');
  readonly opciones = input<readonly OpcionFiltro[]>([]);
  readonly valor = input<string | null>(null);
  readonly cambio = output<string | null>();

  onCambio(valor: string | null): void {
    this.cambio.emit(valor);
  }
}
