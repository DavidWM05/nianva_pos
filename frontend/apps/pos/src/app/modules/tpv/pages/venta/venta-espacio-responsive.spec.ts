import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideRouter } from '@angular/router';
import { CajaActual, CajaService, CuponValidacionService, MetodoPagoService, VentaService } from '@nianva/domain-tpv';
import { NotaCreditoService } from '@nianva/domain-notas-credito';
import { PantallaService } from '@nianva/ui-layout';
import { ToastService } from '@nianva/ui-shared';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { BUSCADOR_CLIENTE, BUSCADOR_PRODUCTO, BUSCADOR_VARIANTE_DE_PRODUCTO } from '../../../../core/buscadores-entidad.tokens';
import { VentaComponent } from './venta.component';

const cajaAbierta: CajaActual = {
  sesion: {
    id: '01J00000000000000000000101',
    folio: 'C-1-1',
    sucursal_id: 1,
    usuario_id: 1,
    monto_apertura: '500.00',
    monto_cierre: null,
    total_ventas_sistema: null,
    diferencia: null,
    fecha_apertura: '2026-07-22T10:00:00.000000Z',
    fecha_cierre: null,
    estado: 'abierta',
  },
  resumen: { ventas_count: 0, total_ventas: '0.00', total_gastos: '0.00' },
  permisos: { abrir: true, cerrar: true, gastos_ver: true, gastos_crear: true },
};

describe('espacio de venta responsivo', () => {
  let fixture: ComponentFixture<VentaComponent>;

  async function crear(ventaAngosta: boolean): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [VentaComponent],
      providers: [
        provideAnimationsAsync(),
        provideRouter([]),
        { provide: PantallaService, useValue: { angosta: signal(false), desdeLg: signal(!ventaAngosta), ventaAngosta: signal(ventaAngosta) } },
        { provide: CajaService, useValue: { actual: vi.fn().mockReturnValue(of(cajaAbierta)) } },
        { provide: VentaService, useValue: { cotizar: vi.fn().mockReturnValue(of({ items: [], subtotal: 0 })), registrar: vi.fn() } },
        { provide: NotaCreditoService, useValue: { activasPorCliente: vi.fn().mockReturnValue(of([])) } },
        { provide: MetodoPagoService, useValue: { listar: vi.fn().mockReturnValue(of([])) } },
        { provide: CuponValidacionService, useValue: { validar: vi.fn() } },
        { provide: ToastService, useValue: { success: vi.fn(), error: vi.fn(), warn: vi.fn() } },
        { provide: BUSCADOR_CLIENTE, useValue: { buscar: vi.fn().mockReturnValue(of([])), obtener: vi.fn() } },
        { provide: BUSCADOR_PRODUCTO, useValue: { buscar: vi.fn().mockReturnValue(of([])), obtener: vi.fn() } },
        { provide: BUSCADOR_VARIANTE_DE_PRODUCTO, useValue: { hijosDe: vi.fn().mockReturnValue(of([])) } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(VentaComponent);
    fixture.detectChanges();
  }

  it('en pantalla ancha muestra busqueda y carrito a la vez', async () => {
    await crear(false);
    const raiz = fixture.nativeElement as HTMLElement;

    expect(raiz.querySelector('nucleo-buscador-linea-producto')).not.toBeNull();
    expect(raiz.querySelector('nucleo-editor-lineas-producto')).not.toBeNull();
    expect(raiz.querySelector('[aria-label="Abrir carrito"]')).toBeNull();
  });

  it('debajo de 1024 px el carrito es un panel que se abre y cierra, con el total siempre visible', async () => {
    await crear(true);
    const raiz = fixture.nativeElement as HTMLElement;
    const abrir = raiz.querySelector<HTMLButtonElement>('[aria-label="Abrir carrito"]');
    expect(abrir).not.toBeNull();
    expect(raiz.querySelector('.venta__carrito')?.getAttribute('aria-hidden')).toBe('true');

    abrir?.click();
    fixture.detectChanges();

    expect(raiz.querySelector('.venta__carrito')?.getAttribute('aria-hidden')).toBeNull();
    expect(raiz.textContent).toContain('Total:');
    expect(raiz.querySelector('[aria-label="Cerrar carrito"]')).not.toBeNull();
  });
});
