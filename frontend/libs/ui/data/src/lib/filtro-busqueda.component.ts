import { ChangeDetectionStrategy, Component, DestroyRef, inject, input, output } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CampoComponent } from '@nianva/ui-forms';
import { Subject, debounceTime } from 'rxjs';

/** Busqueda con espera para no pedir una consulta por cada tecla. */
@Component({
  selector: 'ui-filtro-busqueda',
  standalone: true,
  imports: [CampoComponent],
  template: `
    <ui-campo #campo [etiqueta]="etiqueta()">
      <input
        type="search"
        [id]="campo.controlId()"
        [placeholder]="placeholder()"
        [class]="clase()"
        [value]="valor()"
        (input)="onInput($event)"
      />
    </ui-campo>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FiltroBusquedaComponent {
  readonly etiqueta = input('Buscar');
  readonly placeholder = input('Buscar...');
  readonly valor = input('');
  readonly clase = input('');
  readonly cambio = output<string>();

  private readonly texto = new Subject<string>();

  constructor() {
    this.texto
      .pipe(debounceTime(300), takeUntilDestroyed(inject(DestroyRef)))
      .subscribe((valor) => this.cambio.emit(valor));
  }

  protected onInput(evento: Event): void {
    this.texto.next((evento.target as HTMLInputElement).value);
  }
}
