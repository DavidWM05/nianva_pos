import { DOCUMENT } from '@angular/common';
import { Injectable, effect, inject, signal } from '@angular/core';
import { SesionActualService } from '@nianva/domain-sesion';
import { ToastService } from '@nianva/ui-shared';

import { BloqueoSesionAccionService } from '../../../auth/bloqueo-sesion-accion.service';
import { BloqueoSesionService } from '../../../auth/bloqueo-sesion.service';

const ACTIVIDAD = ['keydown', 'mousemove', 'pointerdown', 'touchstart'] as const;

@Injectable()
export class BloqueoAutomaticoService {
  private readonly documento = inject(DOCUMENT);
  private readonly sesion = inject(SesionActualService);
  private readonly bloqueo = inject(BloqueoSesionService);
  private readonly accion = inject(BloqueoSesionAccionService);
  private readonly toast = inject(ToastService);
  private readonly sinPin = signal(false);

  constructor() {
    effect((limpiar) => {
      const tpv = this.sesion.sesion()?.tpv;
      const minutos = tpv && 'minutos_bloqueo' in tpv ? tpv.minutos_bloqueo : null;
      if (typeof minutos !== 'number' || minutos <= 0 || this.bloqueo.activa() || this.sinPin()) return;

      let espera: ReturnType<typeof setTimeout>;
      const reiniciar = (): void => {
        clearTimeout(espera);
        if (this.bloqueo.activa() || this.sinPin()) return;
        espera = setTimeout(() => {
          this.accion.bloquear(() => {
            this.sinPin.set(true);
            this.toast.error('Configura tu PIN para el bloqueo automático', 'Sin PIN de caja');
          });
        }, minutos * 60_000);
      };

      for (const evento of ACTIVIDAD) this.documento.addEventListener(evento, reiniciar, true);
      reiniciar();
      limpiar(() => {
        clearTimeout(espera);
        for (const evento of ACTIVIDAD) this.documento.removeEventListener(evento, reiniciar, true);
      });
    });
  }
}
