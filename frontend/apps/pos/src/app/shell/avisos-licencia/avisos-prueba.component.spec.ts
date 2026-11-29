import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Sesion, SesionActualService } from '@nianva/domain-sesion';
import { describe, expect, it, vi } from 'vitest';

import { AvisosLicenciaComponent } from './avisos-licencia.component';

describe('AvisosLicenciaComponent durante el periodo de prueba', () => {
  const pruebaHasta = '2026-12-13T12:00:00Z';

  function montar(modo: 'operativa' | 'solo_lectura', motivo: string | null = null, gracia: string | null = null): HTMLElement {
    TestBed.configureTestingModule({ imports: [AvisosLicenciaComponent], providers: [provideRouter([])] });
    TestBed.inject(SesionActualService).establecer({
      licencia: { estado: 'sin_licencia', modo_operativo: modo, motivo, gracia_hasta: gracia, soporte_hasta: null, prueba_hasta: pruebaHasta },
    } as unknown as Sesion);
    const fixture = TestBed.createComponent(AvisosLicenciaComponent);
    fixture.detectChanges();

    return fixture.nativeElement;
  }

  it('muestra los días restantes, el cierre y un enlace a Licencia', () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date('2026-12-11T13:00:00Z'));
      const aviso = montar('operativa').querySelector('ui-alert');
      expect(aviso?.className).toContain('ui-alert--advertencia');
      expect(aviso?.textContent).toContain('Periodo de prueba: quedan 2 días');
      expect(aviso?.textContent).toContain('2026');
      expect(aviso?.querySelector('a')?.getAttribute('href')).toBe('/configuracion?tab=licencia');
    } finally {
      vi.useRealTimers();
    }
  });

  it('da precedencia a solo lectura sobre gracia y prueba', () => {
    const el = montar('solo_lectura', 'prueba_vencida', pruebaHasta);
    expect(el.querySelectorAll('ui-alert')).toHaveLength(1);
    expect(el.textContent).toContain('el periodo de prueba terminó');
    expect(el.textContent).not.toContain('periodo de gracia');
  });

  it('da precedencia a gracia sobre prueba', () => {
    const el = montar('operativa', null, pruebaHasta);
    expect(el.querySelectorAll('ui-alert')).toHaveLength(1);
    expect(el.textContent).toContain('periodo de gracia');
    expect(el.textContent).not.toContain('Periodo de prueba:');
    expect(el.querySelector('ui-alert')?.className).toContain('ui-alert--advertencia');
    const sesion = TestBed.inject(SesionActualService);
    sesion.establecer({ licencia: { ...sesion.licencia(), gracia_hasta: null } } as Sesion);
    TestBed.tick();
    expect(el.textContent).toContain('Periodo de prueba:');
  });
});

