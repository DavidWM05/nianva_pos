import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AuthApiService } from '@nianva/domain-sesion';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AuthStateService } from './auth-state.service';
import { SesionEntrePestanasService } from './sesion-entre-pestanas.service';

describe('SesionEntrePestanasService: logout del servidor por inactividad', () => {
  let router: { url: string; navigate: ReturnType<typeof vi.fn> };
  let logout: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    router = { url: '/nucleo', navigate: vi.fn().mockResolvedValue(true) };
    logout = vi.fn().mockReturnValue(of(undefined));
    TestBed.configureTestingModule({
      providers: [
        { provide: Router, useValue: router },
        { provide: AuthStateService, useValue: { clear: vi.fn() } },
        { provide: AuthApiService, useValue: { logout } },
      ],
    });
  });

  afterEach(() => {
    TestBed.inject(SesionEntrePestanasService).ngOnDestroy();
    vi.unstubAllGlobals();
  });

  it('al vencer por inactividad pide logout al servidor sin esperar la respuesta', () => {
    vi.stubGlobal('BroadcastChannel', undefined);
    const servicio = TestBed.inject(SesionEntrePestanasService);
    servicio.inicializar();

    servicio.cerrarSesion('inactividad');

    expect(logout).toHaveBeenCalledOnce();
  });
});
