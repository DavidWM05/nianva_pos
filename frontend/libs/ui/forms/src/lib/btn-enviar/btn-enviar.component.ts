import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { SOLO_LECTURA, conUmbral } from '@nianva/ui-feedback';

@Component({
  selector: 'ui-btn-enviar',
  standalone: true,
  imports: [MatButton],
  template: `
    <button
      matButton="filled"
      type="submit"
      [attr.form]="formulario()"
      class="ui-btn-enviar"
      [disabled]="enviando() || deshabilitado() || bloqueado()"
      [attr.aria-busy]="enviando()"
      (click)="alClick($event)"
    >
      @if (mostrarIndicador()) {
        <i class="pi pi-spin pi-spinner ui-btn-enviar__indicador" matButtonIcon aria-hidden="true"></i>
      }
      <span>{{ etiqueta() }}</span>
    </button>
  `,
  styleUrl: './btn-enviar.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BtnEnviarComponent {
  readonly formulario = input<string | null>(null);
  readonly etiqueta = input('Guardar');
  readonly enviando = input(false);
  // Deshabilitado por una condicion del formulario (por ejemplo, un abono sin monto), sin estar
  // enviando: no muestra indicador ni aria-busy.
  readonly deshabilitado = input(false);
  /** Permite esta accion concreta aunque la licencia este en solo lectura. */
  readonly permiteSoloLectura = input(false);
  private readonly soloLectura = inject(SOLO_LECTURA);
  protected readonly bloqueado = computed(() => this.soloLectura() && !this.permiteSoloLectura());
  protected readonly mostrarIndicador = conUmbral(this.enviando);

  protected alClick(evento: MouseEvent): void {
    if (this.enviando() || this.bloqueado()) {
      evento.preventDefault();
      evento.stopPropagation();
    }
  }
}
