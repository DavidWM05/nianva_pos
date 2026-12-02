import { DOCUMENT } from '@angular/common';
import { effect, inject, Injectable } from '@angular/core';
import type { SesionResource } from '@nianva/api-contrato';
import { SesionActualService } from '@nianva/domain-sesion';
import { PALETAS_UI } from '@nianva/ui-tokens';

@Injectable({ providedIn: 'root' })
export class PaletaTenantService {
  private readonly html = inject(DOCUMENT).documentElement;
  private readonly sesion = inject(SesionActualService);

  constructor() {
    effect(() => {
      const actual = this.sesion.sesion();
      const clave = actual?.usuario?.tenant_id !== null && actual?.usuario?.tenant_id !== undefined ? actual.paleta : 'nianva';
      if (clave && clave !== 'nianva' && PALETAS_UI.some((paleta) => paleta.clave === clave)) {
        this.html.setAttribute('data-nv-paleta', clave);
      } else {
        this.html.removeAttribute('data-nv-paleta');
      }
    });
  }

  confirmar(paleta: SesionResource['paleta'] | undefined): void {
    const actual = this.sesion.sesion();
    if (actual && paleta !== undefined) {
      this.sesion.establecer({ ...actual, paleta });
    }
  }
}
