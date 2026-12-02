import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
interface OpcionPaleta<Clave extends string> {
  clave: Clave;
  nombre: string;
}

@Component({
  selector: 'ui-paleta-selector',
  standalone: true,
  templateUrl: './paleta-selector.component.html',
  styleUrl: './paleta-selector.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaletaSelectorComponent<Clave extends string> {
  readonly seleccion = input.required<Clave>();
  readonly deshabilitado = input(false);
  readonly seleccionada = output<Clave>();

  readonly opciones = input.required<readonly OpcionPaleta<Clave>[]>();
}
