import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { SesionActualService, type Sesion } from '@nianva/domain-sesion';
import { MetodoPagoService, type MetodoPago } from '@nianva/domain-tpv';
import { ToastService } from '@nianva/ui-feedback';
import { of, throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { OrdenMetodosPagoComponent } from './orden-metodos-pago.component';

const METODOS: MetodoPago[] = [
  { id: 1, nombre: 'Efectivo', tipo: 'efectivo' },
  { id: 2, nombre: 'Tarjeta', tipo: 'tarjeta' },
  { id: 3, nombre: 'Vales', tipo: 'otro' },
];

async function crear(permisos: string[], ordenar = vi.fn((ids: number[]) => of(ids.map((id) => METODOS.find((m) => m.id === id) as MetodoPago)))) {
  const servicio = { listar: vi.fn(() => of(METODOS)), ordenar };
  const toast = { error: vi.fn(), success: vi.fn() };
  TestBed.configureTestingModule({
    providers: [
      { provide: MetodoPagoService, useValue: servicio },
      { provide: ToastService, useValue: toast },
    ],
  });
  TestBed.inject(SesionActualService).establecer({ permisos, modulos_activos: [] } as unknown as Sesion);
  const fixture = TestBed.createComponent(OrdenMetodosPagoComponent);
  const el = fixture.nativeElement as HTMLElement;
  fixture.detectChanges();
  await fixture.whenStable();
  const boton = (nombre: string) =>
    Array.from(el.querySelectorAll('button')).find((b) => (b.getAttribute('aria-label') ?? b.textContent?.trim()) === nombre);
  const clic = (nombre: string) => {
    const b = boton(nombre);
    expect(b, nombre).toBeDefined();
    b?.click();
    fixture.detectChanges();
  };
  const nombres = () => Array.from(el.querySelectorAll('li')).map((li) => li.querySelector('span')?.textContent?.trim());
  return { el, boton, clic, nombres, servicio, toast };
}

describe('OrdenMetodosPagoComponent (D27)', () => {
  it('sin metodos_pago.editar no se muestra ni pide la lista', async () => {
    const { el, servicio } = await crear(['metodos_pago.ver']);

    expect(el.textContent?.trim()).toBe('');
    expect(servicio.listar).not.toHaveBeenCalled();
  });

  it('muestra los métodos en el orden del servidor y no deja subir el primero ni bajar el último', async () => {
    const { nombres, boton } = await crear(['metodos_pago.editar']);

    expect(nombres()).toEqual(['Efectivo', 'Tarjeta', 'Vales']);
    expect(boton('Subir Efectivo')?.disabled).toBe(true);
    expect(boton('Bajar Vales')?.disabled).toBe(true);
    expect(boton('Guardar orden')?.disabled).toBe(true);
  });

  it('con las flechas cambia el orden y guarda la lista completa', async () => {
    const { nombres, clic, servicio, toast } = await crear(['metodos_pago.editar']);

    clic('Subir Vales');
    clic('Subir Vales');
    clic('Bajar Efectivo');
    expect(nombres()).toEqual(['Vales', 'Tarjeta', 'Efectivo']);

    clic('Guardar orden');
    expect(servicio.ordenar).toHaveBeenCalledWith([3, 2, 1]);
    expect(toast.success).toHaveBeenCalledWith('Orden de los métodos de cobro guardado.');
    expect(nombres()).toEqual(['Vales', 'Tarjeta', 'Efectivo']);
  });

  it('si el servidor rechaza, avisa y conserva el orden capturado', async () => {
    const error = new HttpErrorResponse({ status: 422, error: { message: 'El método no existe.' } });
    const { nombres, clic, toast } = await crear(['metodos_pago.editar'], vi.fn(() => throwError(() => error)));

    clic('Bajar Efectivo');
    clic('Guardar orden');

    expect(toast.error).toHaveBeenCalledWith('El método no existe.');
    expect(nombres()).toEqual(['Tarjeta', 'Efectivo', 'Vales']);
  });
});
