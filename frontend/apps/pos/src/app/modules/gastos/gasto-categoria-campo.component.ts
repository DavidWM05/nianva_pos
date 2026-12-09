import { ChangeDetectionStrategy, Component, inject, model, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { GastoService, type GastoCategoria } from '@nianva/domain-tpv';
import { CampoComponent } from '@nianva/ui-forms';

export type SeleccionGastoCategoria = 'otros' | number | null;

@Component({
  selector: 'nucleo-gasto-categoria-campo',
  imports: [FormsModule, CampoComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ui-campo #campo etiqueta="Categoría">
      <select [id]="campo.controlId()" required [ngModelOptions]="{ standalone: true }" [ngModel]="valor()" (ngModelChange)="valor.set($event)">
        <option [ngValue]="null" disabled>Elige una categoría</option>
        <option [ngValue]="'otros'">Otros</option>
        @for (opcion of opciones(); track opcion.id) {
          @if (opcion.nombre !== "Otros") { <option [ngValue]="opcion.id">{{ opcion.nombre }}</option> }
        }
      </select>
    </ui-campo>
    @if (error()) { <p role="alert">No se pudieron cargar las demás categorías.</p> }
  `,
})
export class GastoCategoriaCampoComponent {
  readonly valor = model<SeleccionGastoCategoria>('otros');
  protected readonly opciones = signal<GastoCategoria[]>([]);
  protected readonly error = signal(false);

  constructor() {
    inject(GastoService).categoriasActivas().pipe(takeUntilDestroyed()).subscribe({
      next: (opciones) => this.opciones.set(opciones),
      error: () => this.error.set(true),
    });
  }
}
