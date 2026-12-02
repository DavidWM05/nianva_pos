import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CampoComponent, SelectFiltroComponent } from '@nianva/ui-forms';

import { OpcionOrden } from './filtros.types';

/** Selector de orden con opciones de fecha de alta, nombre, precio o stock. */
@Component({
  selector: 'ui-filtro-orden',
  standalone: true,
  imports: [CampoComponent, FormsModule, SelectFiltroComponent],
  template: `
    <ui-campo etiqueta="Ordenar por">
      <ui-select-filtro
        [opciones]="opcionesSelect()"
        [todas]="false"
        ariaLabel="Ordenar por"
        [ngModel]="valor()"
        (ngModelChange)="onCambio($event)"
      />
    </ui-campo>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FiltroOrdenComponent {
  readonly opciones = input<readonly OpcionOrden[]>([]);
  readonly valor = input<string | null>(null);
  readonly cambio = output<{ campo: string; direccion: 'asc' | 'desc' }>();

  protected readonly opcionesSelect = () =>
    this.opciones().map((opcion) => ({
      label: opcion.label,
      value: `${opcion.campo}:${opcion.direccion}`,
    }));

  onCambio(valor: string | null): void {
    if (valor === null || !valor.includes(':')) return;

    const [campo, direccion] = valor.split(':');
    this.cambio.emit({ campo, direccion: direccion === 'desc' ? 'desc' : 'asc' });
  }
}
