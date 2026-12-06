import { DOCUMENT } from '@angular/common';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SesionActualService } from '@nianva/domain-sesion';
import { ToastService } from '@nianva/ui-shared';
import { of, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AuthService } from '../../../auth/auth.service';
import { BloqueoSesionService } from '../../../auth/bloqueo-sesion.service';
import { BloqueoAutomaticoService } from './bloqueo-automatico.service';

describe('Bloqueo automático del espacio de venta', () => {
  const sesion = signal({ tpv: { minutos_bloqueo: 1 } });
  const activa = signal(false);
  const bloquearSesion = vi.fn();
  const avisar = vi.fn();

  beforeEach(() => {
    vi.useFakeTimers();
    sesion.set({ tpv: { minutos_bloqueo: 1 } });
    activa.set(false);
    bloquearSesion.mockReset().mockReturnValue(of(undefined));
    avisar.mockReset();
    TestBed.configureTestingModule({ providers: [
      BloqueoAutomaticoService,
      { provide: SesionActualService, useValue: { sesion } },
      { provide: AuthService, useValue: { bloquearSesion } },
      { provide: BloqueoSesionService, useValue: { activa, activar: () => activa.set(true) } },
      { provide: ToastService, useValue: { error: avisar } },
    ] });
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  function iniciar(): void {
    TestBed.inject(BloqueoAutomaticoService);
    TestBed.tick();
  }

  it('reinicia la espera con teclado, ratón y tacto, y bloquea tras el intervalo completo', () => {
    iniciar();
    for (const tipo of ['keydown', 'mousemove', 'touchstart']) {
      vi.advanceTimersByTime(59_000);
      TestBed.inject(DOCUMENT).dispatchEvent(new Event(tipo));
    }
    vi.advanceTimersByTime(59_999);
    expect(bloquearSesion).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(bloquearSesion).toHaveBeenCalledOnce();
    expect(activa()).toBe(true);
  });

  it('avisa una vez cuando no hay PIN y deja la sesión abierta', () => {
    bloquearSesion.mockReturnValue(throwError(() => ({ error: { error_code: 'pin_caja_no_configurado' } })));
    iniciar();
    vi.advanceTimersByTime(60_000);
    TestBed.inject(DOCUMENT).dispatchEvent(new Event('keydown'));
    vi.advanceTimersByTime(120_000);
    expect(avisar).toHaveBeenCalledExactlyOnceWith('Configura tu PIN para el bloqueo automático', 'Sin PIN de caja');
    expect(activa()).toBe(false);
  });

  it('vuelve a esperar un intervalo tras desbloquear', () => {
    iniciar();
    vi.advanceTimersByTime(60_000);
    TestBed.tick();
    activa.set(false);
    TestBed.tick();
    vi.advanceTimersByTime(59_999);
    expect(bloquearSesion).toHaveBeenCalledOnce();
    vi.advanceTimersByTime(1);
    expect(bloquearSesion).toHaveBeenCalledTimes(2);
  });
});
