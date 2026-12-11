import { HttpErrorResponse } from '@angular/common/http';
import { DestroyRef, Injectable, Injector, computed, effect, inject, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthApiService, SesionActualService } from '@nianva/domain-sesion';

import { BloqueoSesionService } from './bloqueo-sesion.service';
import { SesionEntrePestanasService } from './sesion-entre-pestanas.service';

const MINUTO = 60_000;
/** Para no inundar el canal: una pestaña avisa su actividad cada 5 s como mucho. */
const INTERVALO_DIFUSION = 5_000;

/**
 * D29: el servidor cierra la sesión tras `minutos_inactividad` sin peticiones
 * (ExpirarSesionInactiva). Este servicio cuenta ese mismo tiempo desde la última respuesta del
 * servidor (actividadInterceptor) o la de otra pestaña (SesionEntrePestanasService), muestra el
 * aviso un minuto antes con la cuenta regresiva y, si vence, cierra la sesión por inactividad
 * como cuando el servidor responde `sesion_inactiva`. Con la sesión bloqueada (SEG-12) el aviso
 * no se muestra: las peticiones responden 423 y no renuevan.
 */
@Injectable({ providedIn: 'root' })
export class AvisoInactividadService {
  private readonly sesion = inject(SesionActualService);
  private readonly pestanas = inject(SesionEntrePestanasService);
  private readonly bloqueo = inject(BloqueoSesionService);
  // AuthApiService por el inyector: el interceptor de actividad depende de este servicio.
  private readonly injector = inject(Injector);

  private readonly mostrando = signal(false);
  private readonly segundos = signal(60);
  private ultimaActividad = Date.now();
  private ultimaDifusion = 0;
  private vence = 0;
  private espera: ReturnType<typeof setTimeout> | undefined;
  private cuenta: ReturnType<typeof setInterval> | undefined;
  private difusionPendiente: ReturnType<typeof setTimeout> | undefined;

  readonly visible = computed(() => this.mostrando() && !this.bloqueo.activa());
  readonly segundosRestantes = this.segundos.asReadonly();

  constructor() {
    this.pestanas.actividadRemota
      .pipe(takeUntilDestroyed())
      .subscribe((momento) => this.registrarActividad(momento, false));

    effect(() => {
      const minutos = this.sesion.sesion()?.minutos_inactividad;
      untracked(() => (minutos ? this.reprogramar() : this.detener()));
    });

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.alVolverVisible);
    }
    inject(DestroyRef).onDestroy(() => {
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', this.alVolverVisible);
      }
      clearTimeout(this.difusionPendiente);
    });
  }

  /** El servidor acaba de atender una petición de esta pestaña (o de otra, sin difundir). */
  registrarActividad(momento = Date.now(), difundir = true): void {
    this.ultimaActividad = Math.max(this.ultimaActividad, momento);
    this.reprogramar();
    if (difundir && momento - this.ultimaDifusion >= INTERVALO_DIFUSION) {
      this.ultimaDifusion = momento;
      this.pestanas.notificarActividad(momento);
      this.programarDifusion();
    }
  }

  /** «Seguir trabajando»: una petición ligera renueva la sesión; el interceptor cierra el aviso. */
  seguirTrabajando(): void {
    this.injector.get(AuthApiService).me().subscribe({
      error: (error: unknown) => {
        if (error instanceof HttpErrorResponse && error.status === 401) this.pestanas.cerrarSesion('inactividad');
      },
    });
  }

  private programarDifusion(): void {
    if (this.difusionPendiente !== undefined) return;

    this.difusionPendiente = setTimeout(() => {
      this.difusionPendiente = undefined;
      this.ultimaDifusion = Date.now();
      this.pestanas.notificarActividad(this.ultimaActividad);
    }, INTERVALO_DIFUSION);
  }

  private alVolverVisible = (): void => {
    if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
    this.recalcular();
  };

  private recalcular(): void {
    if (this.vence === 0) return;

    const restantes = this.vence - Date.now();
    if (restantes <= 0) {
      this.detener();
      this.pestanas.cerrarSesion('inactividad');

      return;
    }

    if (restantes <= MINUTO) {
      if (this.mostrando()) {
        this.actualizar();
      } else {
        clearTimeout(this.espera);
        this.mostrar();
      }

      return;
    }

    this.reprogramar();
  }

  private reprogramar(): void {
    this.detener();
    const minutos = this.sesion.sesion()?.minutos_inactividad;
    if (!minutos) return;
    this.vence = this.ultimaActividad + minutos * MINUTO;
    this.espera = setTimeout(() => this.mostrar(), Math.max(0, this.vence - MINUTO - Date.now()));
  }

  private mostrar(): void {
    this.mostrando.set(true);
    this.actualizar();
    this.cuenta = setInterval(() => this.actualizar(), 1_000);
  }

  private actualizar(): void {
    const restantes = Math.ceil((this.vence - Date.now()) / 1_000);
    if (restantes > 0) {
      this.segundos.set(restantes);
      return;
    }
    this.detener();
    this.pestanas.cerrarSesion('inactividad');
  }

  private detener(): void {
    clearTimeout(this.espera);
    clearInterval(this.cuenta);
    this.mostrando.set(false);
  }
}
