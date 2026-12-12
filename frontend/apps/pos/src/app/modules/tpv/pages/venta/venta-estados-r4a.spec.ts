import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideRouter } from '@angular/router';
import { CajaActual, CajaService, CuponValidacionService, MetodoPagoService, VentaService } from '@nianva/domain-tpv';
import { NotaCreditoService } from '@nianva/domain-notas-credito';
import { SesionActualService } from '@nianva/domain-sesion';
import { PantallaService } from '@nianva/ui-layout';
import { ToastService } from '@nianva/ui-shared';
import { NEVER, of, throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { BUSCADOR_CLIENTE, BUSCADOR_PRODUCTO, BUSCADOR_VARIANTE_DE_PRODUCTO } from '../../../../core/buscadores-entidad.tokens';
import { VentaComponent } from './venta.component';

const cajaAbierta: CajaActual = {
  sesion: { id: '01J00000000000000000000101', sucursal_id: 1, usuario_id: 1, monto_apertura: '500.00', monto_cierre: null, fecha_apertura: '2026-07-22T10:00:00.000000Z', fecha_cierre: null, estado: 'abierta' },
  resumen: { ventas_count: 0, total_ventas: '0.00', total_gastos: '0.00' },
  permisos: { abrir: true, cerrar: true, gastos_ver: true, gastos_crear: true },
};

async function crear(actual: ReturnType<typeof vi.fn>) {
  await TestBed.configureTestingModule({
    imports: [VentaComponent],
    providers: [
      provideAnimationsAsync(), provideRouter([]),
      { provide: PantallaService, useValue: { angosta: signal(false), desdeLg: signal(true), ventaAngosta: signal(false) } },
      { provide: CajaService, useValue: { actual } },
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
  const fixture = TestBed.createComponent(VentaComponent);
  fixture.detectChanges();
  return fixture;
}

describe('Venta R4a estados', () => {
  it('carga con skeleton de espacio de venta', async () => {
    const fixture = await crear(vi.fn().mockReturnValue(NEVER));
    expect((fixture.nativeElement as HTMLElement).querySelector('.ui-skeleton__espacio-venta')).not.toBeNull();
  });

  it('sin terminal muestra estado propio', async () => {
    const fixture = await crear(vi.fn().mockReturnValue(of(cajaAbierta)));
    TestBed.inject(SesionActualService).establecer({ terminal: null, permisos: [], modulos_activos: [] } as never);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Elige una terminal');
  });

  it('error muestra mensaje real y Reintentar vuelve a consultar', async () => {
    const actual = vi.fn().mockReturnValue(throwError(() => new HttpErrorResponse({ status: 500, error: { message: 'Caja no disponible.' } })));
    const fixture = await crear(actual);
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Caja no disponible.');
    (el.querySelector('ui-alert button') as HTMLButtonElement).click();
    expect(actual).toHaveBeenCalledTimes(2);
  });

  it('caja cerrada conserva su mensaje', async () => {
    const fixture = await crear(vi.fn().mockReturnValue(of({ ...cajaAbierta, sesion: null, resumen: null })));
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('No hay una caja abierta');
  });
});
