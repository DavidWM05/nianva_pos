import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Sesion, SesionActualService } from '@nianva/domain-sesion';
import { describe, expect, it } from 'vitest';

import { AvisosLicenciaComponent } from './avisos-licencia.component';

describe('AvisosLicenciaComponent', () => {
  function montar(licencia: Sesion['licencia']): HTMLElement {
    TestBed.configureTestingModule({
      imports: [AvisosLicenciaComponent],
      providers: [provideRouter([])],
    });
    TestBed.inject(SesionActualService).establecer({ licencia } as Sesion);
    const fixture = TestBed.createComponent(AvisosLicenciaComponent);
    fixture.detectChanges();

    return fixture.nativeElement as HTMLElement;
  }

  it('en solo lectura muestra el aviso de peligro con el motivo', () => {
    const el = montar({ estado: 'revocada', modo_operativo: 'solo_lectura', motivo: 'revocada', gracia_hasta: null, soporte_hasta: null, prueba_hasta: null });

    const aviso = el.querySelector('ui-alert');
    expect(aviso?.className).toContain('ui-alert--peligro');
    expect(aviso?.textContent).toContain('revocada');
  });

  it('en gracia muestra la advertencia con la fecha', () => {
    const el = montar({ estado: 'activa', modo_operativo: 'operativa', motivo: null, gracia_hasta: '2026-12-04T08:00:00Z', soporte_hasta: null, prueba_hasta: null });

    const aviso = el.querySelector('ui-alert');
    expect(aviso?.className).toContain('ui-alert--advertencia');
    expect(aviso?.textContent).toContain('2026');
  });

  it('sin solo lectura ni gracia no muestra aviso', () => {
    const el = montar(null);

    expect(el.querySelector('ui-alert')).toBeNull();
  });
});
