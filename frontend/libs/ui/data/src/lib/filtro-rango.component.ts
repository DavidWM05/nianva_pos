import {
  ChangeDetectionStrategy,
  Component,
  OnChanges,
  input,
  output,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CampoComponent, InputDineroComponent } from '@nianva/ui-forms';

export type ValorRango = string | number | null;

/** Rango de importe o de fecha. Se emite completo cada vez que cambia un extremo. */
@Component({
  selector: 'ui-filtro-rango',
  standalone: true,
  imports: [CampoComponent, FormsModule, InputDineroComponent],
  template: `
    <ui-campo [etiqueta]="etiqueta()">
      <div class="ui-filtro-rango">
        @if (tipo() === 'dinero') {
          <ui-input-dinero
            [ariaLabel]="etiqueta() + ' mínimo'"
            placeholder="Mínimo"
            [ngModel]="desdeActual()"
            (ngModelChange)="cambiarDesde($event)"
          />
          <ui-input-dinero
            [ariaLabel]="etiqueta() + ' máximo'"
            placeholder="Máximo"
            [ngModel]="hastaActual()"
            (ngModelChange)="cambiarHasta($event)"
          />
        } @else {
          <input
            type="date"
            [attr.aria-label]="etiqueta() + ' desde'"
            [ngModel]="desdeActual()"
            (ngModelChange)="cambiarDesde($event)"
          />
          <input
            type="date"
            [attr.aria-label]="etiqueta() + ' hasta'"
            [ngModel]="hastaActual()"
            (ngModelChange)="cambiarHasta($event)"
          />
        }
      </div>
    </ui-campo>
  `,
  styles: ['.ui-filtro-rango{display:flex;gap:var(--nv-spacing-2);align-items:flex-end}.ui-filtro-rango>*{flex:1 1 0;min-width:0}'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FiltroRangoComponent implements OnChanges {
  readonly tipo = input<'dinero' | 'fecha'>('dinero');
  readonly etiqueta = input('Rango');
  readonly desde = input<ValorRango>(null);
  readonly hasta = input<ValorRango>(null);
  readonly cambio = output<{ desde: ValorRango; hasta: ValorRango }>();

  protected readonly desdeActual = signal<ValorRango>(null);
  protected readonly hastaActual = signal<ValorRango>(null);

  ngOnChanges(): void {
    this.desdeActual.set(this.desde());
    this.hastaActual.set(this.hasta());
  }

  cambiarDesde(valor: ValorRango): void {
    this.desdeActual.set(valor);
    this.cambio.emit({ desde: valor, hasta: this.hastaActual() });
  }

  cambiarHasta(valor: ValorRango): void {
    this.hastaActual.set(valor);
    this.cambio.emit({ desde: this.desdeActual(), hasta: valor });
  }
}
