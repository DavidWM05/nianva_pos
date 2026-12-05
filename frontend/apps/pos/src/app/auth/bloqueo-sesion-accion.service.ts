import { Injectable, inject } from '@angular/core';
import { ToastService, esErrorNegocio } from '@nianva/ui-shared';

import { AuthService } from './auth.service';
import { BloqueoSesionService } from './bloqueo-sesion.service';

@Injectable({ providedIn: 'root' })
export class BloqueoSesionAccionService {
  private readonly auth = inject(AuthService);
  private readonly bloqueo = inject(BloqueoSesionService);
  private readonly toast = inject(ToastService);

  bloquear(): void {
    this.auth.bloquearSesion().subscribe({
      next: () => this.bloqueo.activar(),
      error: (error: unknown) => {
        if (esErrorNegocio(error, 'pin_caja_no_configurado')) {
          this.toast.error('Configura tu PIN de caja en Preferencias antes de bloquear la sesión.', 'Sin PIN de caja');
        }
      },
    });
  }
}
