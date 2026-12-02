import { ChangeDetectionStrategy, Component, OnChanges, ViewChild, input, output } from '@angular/core';
import { BuscadorEntidad, EntidadSelectorComponent } from '@nianva/ui-shared';

/**
 * Filtro por relacion. Recibe el BuscadorEntidad ya resuelto por el token de la app; no conoce
 * el servicio concreto de la entidad.
 */
@Component({
  selector: 'ui-filtro-relacion',
  standalone: true,
  imports: [EntidadSelectorComponent],
  template: `
    <nucleo-entidad-selector
      [buscador]="buscador()"
      [label]="etiqueta()"
      [placeholder]="placeholder()"
      [valorInicial]="valorInicial()"
      (seleccionado)="seleccionado.emit($event)"
    />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FiltroRelacionComponent implements OnChanges {
  @ViewChild(EntidadSelectorComponent) private selector?: EntidadSelectorComponent;

  readonly buscador = input.required<BuscadorEntidad>();
  readonly etiqueta = input('Relación');
  readonly placeholder = input('Buscar...');
  readonly valorInicial = input<number | null>(null);
  readonly seleccionado = output<number | null>();

  ngOnChanges(): void {
    if (this.valorInicial() === null) {
      this.selector?.limpiar();
    }
  }
}
