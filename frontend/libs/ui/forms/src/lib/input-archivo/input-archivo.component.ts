import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import { MatButton } from '@angular/material/button';

@Component({
  selector: 'ui-input-archivo',
  imports: [MatButton],
  template: `
    <label hidden>
      {{ etiqueta() }}
      <input #archivo hidden type="file" [accept]="aceptar()" [disabled]="deshabilitado()" (change)="seleccionar(archivo)" />
    </label>
    @if (vistaPrevia(); as src) {
      <img [src]="src" [alt]="etiqueta()" />
    }
    <div class="acciones">
      <button matButton="outlined" type="button" [disabled]="deshabilitado()" (click)="archivo.click()">Elegir imagen</button>
      <span aria-live="polite">{{ nombre() || (vistaPrevia() ? 'Imagen actual' : 'Sin archivo') }}</span>
      @if (vistaPrevia()) {
        <button matButton type="button" [disabled]="deshabilitado()" (click)="quitado.emit()">Quitar</button>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host { display: grid; gap: var(--nv-spacing-2); }
    .acciones { display: flex; flex-wrap: wrap; align-items: center; gap: var(--nv-spacing-2); }
    img { max-inline-size: min(100%, 10rem); max-block-size: 10rem; border-radius: var(--nv-radius-md); object-fit: contain; }
  `,
})
export class InputArchivoComponent {
  readonly etiqueta = input.required<string>();
  readonly aceptar = input('');
  readonly deshabilitado = input(false);
  readonly seleccionado = output<File>();
  readonly vistaPrevia = input<string | null>(null);
  readonly nombre = input<string | null>(null);
  readonly quitado = output<void>();

  protected seleccionar(control: HTMLInputElement): void {
    const archivo = control.files?.item(0);
    if (archivo) {
      this.seleccionado.emit(archivo);
      control.value = '';
    }
  }
}
