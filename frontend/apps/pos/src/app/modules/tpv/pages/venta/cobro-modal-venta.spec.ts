import { signal } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideRouter } from '@angular/router';
import { CajaActual, CajaService, CuponValidacionService, MetodoPagoService, VentaService } from '@nianva/domain-tpv';
import { ConfirmDialogService } from '@nianva/ui-feedback';
import { NotaCreditoService } from '@nianva/domain-notas-credito';
import { PantallaService } from '@nianva/ui-layout';
import { ToastService } from '@nianva/ui-shared';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { BUSCADOR_CLIENTE, BUSCADOR_PRODUCTO, BUSCADOR_VARIANTE_DE_PRODUCTO } from '../../../../core/buscadores-entidad.tokens';
import { VentaComponent } from './venta.component';

const caja: CajaActual = { sesion: { id: '01J00000000000000000000100', folio: 'C1', sucursal_id: 1, usuario_id: 1, monto_apertura: '0', monto_cierre: null, total_ventas_sistema: null, diferencia: null, fecha_apertura: '2026-01-01T00:00:00Z', fecha_cierre: null, estado: 'abierta' }, resumen: null, permisos: { abrir: true, cerrar: true, gastos_ver: true, gastos_crear: true } };

describe('Cobro en modal de Venta', () => {
  afterEach(async () => { TestBed.inject(MatDialog).closeAll(); await new Promise((resolver) => setTimeout(resolver, 300)); });
  async function crear() {
    await TestBed.configureTestingModule({ imports: [VentaComponent], providers: [
      provideAnimationsAsync(), provideRouter([]),
      { provide: ConfirmDialogService, useValue: { confirm: vi.fn() } },
      { provide: PantallaService, useValue: { angosta: signal(false), ventaAngosta: signal(false) } },
      { provide: CajaService, useValue: { actual: vi.fn().mockReturnValue(of(caja)) } },
      { provide: VentaService, useValue: { cotizar: vi.fn().mockReturnValue(of({ items: [], subtotal: 100 })), registrar: vi.fn() } },
      { provide: NotaCreditoService, useValue: { activasPorCliente: vi.fn().mockReturnValue(of([])) } },
      { provide: MetodoPagoService, useValue: { listar: vi.fn().mockReturnValue(of([{ id: 1, nombre: 'Efectivo', tipo: 'efectivo' }])) } },
      { provide: CuponValidacionService, useValue: { validar: vi.fn() } },
      { provide: ToastService, useValue: { success: vi.fn(), error: vi.fn(), warn: vi.fn() } },
      { provide: BUSCADOR_CLIENTE, useValue: { buscar: vi.fn().mockReturnValue(of([])), obtener: vi.fn() } },
      { provide: BUSCADOR_PRODUCTO, useValue: { buscar: vi.fn().mockReturnValue(of([])), obtener: vi.fn() } },
      { provide: BUSCADOR_VARIANTE_DE_PRODUCTO, useValue: { hijosDe: vi.fn().mockReturnValue(of([])) } },
    ] }).compileComponents();
    const fixture = TestBed.createComponent(VentaComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('F9 con el modal cerrado abre el cobro y no registra', async () => {
    const fixture = await crear();
    const venta = fixture.componentInstance;
    venta.onLineaAgregada({ variante_id: 5, cantidad: 1, etiqueta: 'Pieza' });
    fixture.detectChanges();
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'F9' }));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(document.querySelector('[role="dialog"]')).not.toBeNull();
    expect(TestBed.inject(VentaService).registrar).not.toHaveBeenCalled();
  });

  it('el modal cerrado no muestra pagos a medias y al cerrarlo conserva la venta', async () => {
    const fixture = await crear();
    const venta = fixture.componentInstance;
    venta.onLineaAgregada({ variante_id: 5, cantidad: 1, etiqueta: 'Pieza' });
    fixture.detectChanges();
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    venta['abrirCobro']();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(document.querySelector('[role="dialog"]')).not.toBeNull();
    expect(document.querySelector('nucleo-lineas-pago')).not.toBeNull();
    venta['onPagosCambio']({ pagos: [{ metodo_pago_id: 1, monto: 100 }], cuadra: true, suma: 100 });
    venta['cerrarCobro']();
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise((resolver) => setTimeout(resolver, 300));
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(venta['itemsActuales']()).toHaveLength(1);
    expect(venta['pagosActuales']()).toHaveLength(1);
  });
});
