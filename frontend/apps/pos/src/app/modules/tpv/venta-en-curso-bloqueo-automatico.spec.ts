import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SesionActualService } from '@nianva/domain-sesion';
import { VentaService } from '@nianva/domain-tpv';
import { of } from 'rxjs';
import { describe, expect, it } from 'vitest';

import { AuthService } from '../../auth/auth.service';
import { BloqueoSesionAccionService } from '../../auth/bloqueo-sesion-accion.service';
import { BloqueoSesionService } from '../../auth/bloqueo-sesion.service';
import { VentaEnCursoService } from './venta-en-curso.service';

describe('Carrito durante el bloqueo automático', () => {
  function bloquearCarrito() {
    const sesion = signal<{ usuario: { id: number } } | null>({ usuario: { id: 1 } });
    TestBed.configureTestingModule({ providers: [
      { provide: VentaService, useValue: { cotizar: () => of({ items: [], subtotal: 0 }) } },
      { provide: SesionActualService, useValue: { sesion } },
      { provide: AuthService, useValue: { bloquearSesion: () => of(undefined) } },
    ] });
    const carrito = TestBed.inject(VentaEnCursoService);
    const bloqueo = TestBed.inject(BloqueoSesionService);
    carrito.agregarLinea({ variante_id: 5, cantidad: 2, etiqueta: 'Agua' });
    TestBed.tick();

    TestBed.inject(BloqueoSesionAccionService).bloquear(() => undefined);
    TestBed.tick();
    expect(bloqueo.activa()).toBe(true);
    expect(carrito.lineas()).toHaveLength(1);
    return { carrito, bloqueo, sesion };
  }

  it('conserva el carrito hasta después de desbloquear', () => {
    const { carrito, bloqueo } = bloquearCarrito();
    bloqueo.desactivar();
    TestBed.tick();

    expect(carrito.lineas()[0]?.cantidad).toBe(2);
  });

  it('limpia el carrito si se cierra la sesión bloqueada', () => {
    const { carrito, bloqueo, sesion } = bloquearCarrito();
    bloqueo.descartar();
    sesion.set(null);
    TestBed.tick();

    expect(carrito.lineas()).toEqual([]);
  });
});
