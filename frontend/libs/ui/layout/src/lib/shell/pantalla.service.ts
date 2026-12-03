import { DestroyRef, Injectable, InjectionToken, inject, signal } from '@angular/core';

/**
 * Ancho (px) desde el que la pantalla deja de ser angosta: el breakpoint `md`
 * de ui/tokens. ui-tokens no se compila como lib, asi que aqui va el valor y
 * pantalla.service.spec.ts comprueba que coincide con `breakpoints.md`.
 */
export const ANCHO_PANTALLA_MD = new InjectionToken<number>('ANCHO_PANTALLA_MD', { factory: () => 768 });

/** Ancho (px) desde el que la pantalla usa la maquetacion ancha: `lg` de ui/tokens. */
export const ANCHO_PANTALLA_LG = new InjectionToken<number>('ANCHO_PANTALLA_LG', { factory: () => 992 });

/** Ancho propio del espacio de venta: debajo de 1024 el carrito es un panel. */
export const ANCHO_PANTALLA_VENTA = new InjectionToken<number>('ANCHO_PANTALLA_VENTA', { factory: () => 1024 });

/**
 * Si la pantalla es angosta (por debajo de `md`) o ancha (desde `lg`). Los
 * componentes resuelven su responsividad con estas senales (UI-04): una
 * pantalla de `apps/**` no declara `@media`.
 */
@Injectable({ providedIn: 'root' })
export class PantallaService {
  // Primero `lg` y despues `md`: pantalla.service.spec.ts captura el callback de la ultima
  // consulta para probar `angosta`, y debe seguir recibiendo el de `md`.
  private readonly consultaLg =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia(`(min-width: ${inject(ANCHO_PANTALLA_LG)}px)`)
      : null;
  private readonly consulta =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia(`(max-width: ${inject(ANCHO_PANTALLA_MD) - 1}px)`)
      : null;
  private readonly consultaVenta =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia(`(max-width: ${inject(ANCHO_PANTALLA_VENTA) - 1}px)`)
      : null;

  private readonly angostaSignal = signal(this.consulta?.matches ?? false);
  private readonly desdeLgSignal = signal(this.consultaLg?.matches ?? false);
  private readonly ventaAngostaSignal = signal(this.consultaVenta?.matches ?? false);

  /** Verdadero por debajo de `md` (768 px). */
  readonly angosta = this.angostaSignal.asReadonly();
  /** Verdadero desde `lg` (992 px). */
  readonly desdeLg = this.desdeLgSignal.asReadonly();
  /** Verdadero por debajo de 1024 px: el carrito de venta pasa a panel. */
  readonly ventaAngosta = this.ventaAngostaSignal.asReadonly();

  constructor() {
    if (this.consulta === null) {
      return;
    }

    const alCambiar = (evento: MediaQueryListEvent) => this.angostaSignal.set(evento.matches);
    const alCambiarLg = (evento: MediaQueryListEvent) => this.desdeLgSignal.set(evento.matches);
    const alCambiarVenta = (evento: MediaQueryListEvent) => this.ventaAngostaSignal.set(evento.matches);
    this.consultaLg?.addEventListener('change', alCambiarLg);
    this.consultaVenta?.addEventListener('change', alCambiarVenta);
    this.consulta.addEventListener('change', alCambiar);
    inject(DestroyRef).onDestroy(() => {
      this.consulta?.removeEventListener('change', alCambiar);
      this.consultaLg?.removeEventListener('change', alCambiarLg);
      this.consultaVenta?.removeEventListener('change', alCambiarVenta);
    });
  }
}
