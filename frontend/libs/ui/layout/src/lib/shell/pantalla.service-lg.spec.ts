import { TestBed } from '@angular/core/testing';
import { breakpoints } from '@nianva/ui-tokens';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ANCHO_PANTALLA_LG, PantallaService } from './pantalla.service';

describe('PantallaService · desdeLg', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('usa el breakpoint lg y sigue sus cambios', () => {
    let alCambiarLg: ((evento: MediaQueryListEvent) => void) | undefined;
    const matchMedia = vi.fn((consulta: string) => ({
      media: consulta,
      matches: consulta.includes('min-width'),
      addEventListener: (_: string, fn: (evento: MediaQueryListEvent) => void) => {
        if (consulta.includes('min-width')) {
          alCambiarLg = fn;
        }
      },
      removeEventListener: vi.fn(),
    }));
    vi.stubGlobal('matchMedia', matchMedia);

    const pantalla = TestBed.inject(PantallaService);

    expect(matchMedia).toHaveBeenCalledWith(`(min-width: ${breakpoints.lg}px)`);
    expect(TestBed.inject(ANCHO_PANTALLA_LG)).toBe(breakpoints.lg);
    expect(pantalla.desdeLg()).toBe(true);

    alCambiarLg?.({ matches: false } as MediaQueryListEvent);
    expect(pantalla.desdeLg()).toBe(false);
  });
});
