import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SesionActualService } from '@nianva/domain-sesion';
import { VentaService } from '@nianva/domain-tpv';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

@Component({ standalone: true, template: '' })
class HostVentaEnCurso {}

import { BloqueoSesionService } from '../../auth/bloqueo-sesion.service';
import { VentaEnCursoService } from './venta-en-curso.service';

describe('VentaEnCursoService', () => {
  function crear(sesion = signal({ usuario: { id: 1 } }), activa = signal(false)): VentaEnCursoService {
    TestBed.configureTestingModule({
      providers: [
        VentaEnCursoService,
        { provide: VentaService, useValue: { cotizar: vi.fn().mockReturnValue(of({ items: [], subtotal: 0 })) } },
        { provide: SesionActualService, useValue: { sesion: sesion.asReadonly() } },
        { provide: BloqueoSesionService, useValue: { activa: activa.asReadonly() } },
      ],
    });

    return TestBed.inject(VentaEnCursoService);
  }

  it('conserva lineas, cliente y descuentos en memoria', () => {
    const servicio = crear();

    servicio.clienteId.set('01J00000000000000000000009');
    servicio.descuentoManual.set(25);
    servicio.agregarLinea({ variante_id: 5, presentacion_id: 8, cantidad: 2, etiqueta: 'Agua (Caja)' });

    expect(servicio.lineas()).toHaveLength(1);
    expect(servicio.lineas()[0]).toMatchObject({ variante_id: 5, presentacion_id: 8, cantidad: 2, etiqueta: 'Agua (Caja)' });
    expect(servicio.clienteId()).toBe('01J00000000000000000000009');
    expect(servicio.descuentoManual()).toBe(25);
  });

  it('limpiar() deja la venta en curso vacia', () => {
    const servicio = crear();
    servicio.agregarLinea({ variante_id: 5, cantidad: 1, etiqueta: 'Agua' });
    servicio.clienteId.set('01J00000000000000000000009');

    servicio.limpiar();

    expect(servicio.lineas()).toEqual([]);
    expect(servicio.subtotal()).toBe(0);
    expect(servicio.clienteId()).toBeNull();
    expect(servicio.descuentoManual()).toBeNull();
  });

  it('se limpia al cerrar sesion', async () => {
    const sesion = signal<{ usuario: { id: number } } | null>({ usuario: { id: 1 } });
    const servicio = crear(sesion as never);
    servicio.agregarLinea({ variante_id: 5, cantidad: 1, etiqueta: 'Agua' });

    const fixture = TestBed.createComponent(HostVentaEnCurso);
    fixture.detectChanges();
    sesion.set(null);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(servicio.lineas()).toEqual([]);
  });

  it('se limpia al bloquear la terminal', () => {
    const activa = signal(false);
    const servicio = crear(signal({ usuario: { id: 1 } }), activa);
    servicio.agregarLinea({ variante_id: 5, cantidad: 1, etiqueta: 'Agua' });

    const fixture = TestBed.createComponent(HostVentaEnCurso);
    fixture.detectChanges();
    activa.set(true);
    fixture.detectChanges();

    expect(servicio.lineas()).toEqual([]);
  });
});
