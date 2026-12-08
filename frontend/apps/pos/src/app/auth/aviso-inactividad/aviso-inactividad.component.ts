import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { ModalComponent } from '@nianva/ui-overlays';

import { AvisoInactividadService } from '../aviso-inactividad.service';

/**
 * D29: el aviso de inactividad, montado una vez en la raíz. Cerrarlo con Escape o la X también
 * cuenta como «Seguir trabajando»: quien lo cierra está frente a la pantalla.
 */
@Component({
  selector: 'nucleo-aviso-inactividad',
  standalone: true,
  imports: [MatButton, ModalComponent],
  template: `
    @if (aviso.visible()) {
      <ui-modal titulo="¿Sigues ahí?" tamano="sm" [visible]="true" (cerrado)="seguir()">
        <p>Por inactividad, tu sesión se cerrará en <strong class="aviso-inactividad__cuenta">{{ restante() }}</strong>.</p>
        <div acciones>
          <button matButton="filled" type="button" (click)="seguir()">Seguir trabajando</button>
        </div>
      </ui-modal>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvisoInactividadComponent {
  protected readonly aviso = inject(AvisoInactividadService);

  /** Cuenta regresiva en m:ss. */
  protected readonly restante = computed(() => {
    const segundos = this.aviso.segundosRestantes();
    return `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, '0')}`;
  });

  protected seguir(): void {
    this.aviso.seguirTrabajando();
  }
}
