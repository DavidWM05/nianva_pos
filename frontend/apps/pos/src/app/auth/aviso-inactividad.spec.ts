import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { SesionActualService, type Sesion } from '@nianva/domain-sesion';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import basicoJson from '@nianva/domain-sesion/fixtures/basico.json';
import { actividadInterceptor } from './actividad.interceptor';
import { AuthStateService } from './auth-state.service';
import { AvisoInactividadService } from './aviso-inactividad.service';
import { BloqueoSesionService } from './bloqueo-sesion.service';
import { SesionEntrePestanasService } from './sesion-entre-pestanas.service';

/** Canal falso: guarda las instancias para simular el mensaje de otra pestaña. */
class CanalFalso {
  static instancias: CanalFalso[] = [];
  static enviados: unknown[] = [];
  onmessage: ((evento: { data: unknown }) => void) | null = null;
  constructor() {
    CanalFalso.instancias.push(this);
  }
  postMessage(mensaje: unknown): void {
    CanalFalso.enviados.push(mensaje);
  }
  close(): void {
    // Sin recursos que liberar.
  }
}

const MINUTO = 60_000;
const INTERVALO_DIFUSION = 5_000;

/** D29: aviso un minuto antes de que la sesión venza por inactividad, coordinado entre pestañas. */
describe('AvisoInactividadService', () => {
  let router: { url: string; navigate: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-08T10:00:00Z'));
    CanalFalso.instancias = [];
    CanalFalso.enviados = [];
    vi.stubGlobal('BroadcastChannel', CanalFalso);
    router = { url: '/inicio', navigate: vi.fn().mockResolvedValue(true) };
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([actividadInterceptor])),
        provideHttpClientTesting(),
        { provide: Router, useValue: router },
        { provide: AuthStateService, useValue: { clear: vi.fn(), refrescarCapacidades: vi.fn() } },
      ],
    });
    TestBed.inject(SesionEntrePestanasService).inicializar();
  });

  afterEach(() => {
    TestBed.inject(SesionEntrePestanasService).ngOnDestroy();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  function iniciar(minutos = 3): AvisoInactividadService {
    const sesion = { ...basicoJson.data, minutos_inactividad: minutos } as unknown as Sesion;
    TestBed.inject(SesionActualService).establecer(sesion);
    const aviso = TestBed.inject(AvisoInactividadService);
    aviso.registrarActividad();
    TestBed.tick();
    return aviso;
  }

  it('aparece un minuto antes de que venza, con la cuenta regresiva', () => {
    const aviso = iniciar(3);

    vi.advanceTimersByTime(2 * MINUTO - 1_000);
    expect(aviso.visible()).toBe(false);

    vi.advanceTimersByTime(1_000);
    expect(aviso.visible()).toBe(true);
    expect(aviso.segundosRestantes()).toBe(60);

    vi.advanceTimersByTime(15_000);
    expect(aviso.segundosRestantes()).toBe(45);
  });

  it('cualquier respuesta del servidor reinicia la cuenta', () => {
    const aviso = iniciar(3);
    const http = TestBed.inject(HttpClient);
    const backend = TestBed.inject(HttpTestingController);

    vi.advanceTimersByTime(MINUTO + 30_000);
    http.get('/api/v1/productos').subscribe();
    backend.expectOne('/api/v1/productos').flush({ data: [] });

    vi.advanceTimersByTime(MINUTO);
    expect(aviso.visible()).toBe(false);
    vi.advanceTimersByTime(MINUTO);
    expect(aviso.visible()).toBe(true);
  });

  it('«Seguir trabajando» renueva con una petición ligera y lo cierra', () => {
    const aviso = iniciar(3);
    const backend = TestBed.inject(HttpTestingController);
    vi.advanceTimersByTime(2 * MINUTO);
    expect(aviso.visible()).toBe(true);

    aviso.seguirTrabajando();
    const peticion = backend.expectOne((req) => req.url.endsWith('/user'));
    expect(peticion.request.method).toBe('GET');
    peticion.flush({ data: { id: 1 } });

    expect(aviso.visible()).toBe(false);
    vi.advanceTimersByTime(2 * MINUTO - 1_000);
    expect(aviso.visible()).toBe(false);
  });

  it('al volver a primer plano recalcula la cuenta con el reloj real', () => {
    Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });
    const aviso = iniciar(3);

    vi.advanceTimersByTime(2 * MINUTO);
    expect(aviso.segundosRestantes()).toBe(60);

    vi.setSystemTime(new Date(Date.now() + 30_000));
    document.dispatchEvent(new Event('visibilitychange'));

    expect(aviso.segundosRestantes()).toBe(30);
  });

  it('difunde la última actividad al final de la ventana de 5 s', () => {
    iniciar(3);
    CanalFalso.enviados = [];

    vi.advanceTimersByTime(INTERVALO_DIFUSION);

    expect(CanalFalso.enviados.some((mensaje) => typeof mensaje === 'string' && mensaje.startsWith('actividad:'))).toBe(true);
  });

  it('avisa a las demás pestañas de la actividad de esta', () => {
    iniciar(3);

    expect(CanalFalso.enviados.some((mensaje) => typeof mensaje === 'string' && mensaje.startsWith('actividad:'))).toBe(true);
  });

  it('la actividad de otra pestaña lo cierra aquí y no cierra la sesión', () => {
    const aviso = iniciar(3);
    const authState = TestBed.inject(AuthStateService);
    vi.advanceTimersByTime(2 * MINUTO);
    expect(aviso.visible()).toBe(true);

    for (const canal of CanalFalso.instancias) canal.onmessage?.({ data: 'actividad:' + Date.now() });

    expect(aviso.visible()).toBe(false);
    expect(authState.clear).not.toHaveBeenCalled();
    vi.advanceTimersByTime(2 * MINUTO - 1_000);
    expect(aviso.visible()).toBe(false);
  });

  it('si vence, cierra la sesión por inactividad y va al login como hoy', () => {
    const aviso = iniciar(3);

    vi.advanceTimersByTime(3 * MINUTO);

    expect(aviso.visible()).toBe(false);
    expect(router.navigate).toHaveBeenCalledWith(['/login'], { queryParams: { aviso: 'inactividad' } });
  });

  it('con la sesión bloqueada no se muestra, pero sigue contando', () => {
    const aviso = iniciar(3);
    TestBed.inject(BloqueoSesionService).activar('manual');

    vi.advanceTimersByTime(2 * MINUTO);

    expect(aviso.visible()).toBe(false);
  });
});
