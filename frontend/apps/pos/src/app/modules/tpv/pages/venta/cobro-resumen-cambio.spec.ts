import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideRouter } from '@angular/router';
import { CajaActual, CajaService, CuponValidacionService, MetodoPagoService, VentaService } from '@nianva/domain-tpv';
import { ConfirmDialogService } from '@nianva/ui-feedback';
import { NotaCreditoService } from '@nianva/domain-notas-credito';
import { PantallaService } from '@nianva/ui-layout';
import { ToastService } from '@nianva/ui-shared';
import { of } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BUSCADOR_CLIENTE, BUSCADOR_PRODUCTO, BUSCADOR_VARIANTE_DE_PRODUCTO } from '../../../../core/buscadores-entidad.tokens';
import { VentaComponent } from './venta.component';

// UI19-H5-10 / R4e: Total, Pagado y Pendiente van en el resumen; Cambio destaca junto al efectivo y,
// si el efectivo no alcanza, lo dice con texto («Falta») en lugar de un cambio negativo.
const caja: CajaActual = { sesion: { id: '01J00000000000000000000100', folio: 'C1', sucursal_id: 1, usuario_id: 1, monto_apertura: '0', monto_cierre: null, total_ventas_sistema: null, diferencia: null, fecha_apertura: '2026-01-01T00:00:00Z', fecha_cierre: null, estado: 'abierta' }, resumen: null, permisos: { abrir: true, cerrar: true, gastos_ver: true, gastos_crear: true } };

describe('Cobro: resumen con Total, Pendiente y Cambio', () => {
  async function abrirCobro(montoEfectivo: number, recibido: number | null) {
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
    const venta = fixture.componentInstance;
    venta.onLineaAgregada({ variante_id: 5, cantidad: 1, etiqueta: 'Pieza' });
    venta['abrirCobro']();
    fixture.detectChanges();
    await fixture.whenStable();
    // Las líneas de pago recalculan el monto en efectivo en cada emisión; aquí se fija para probar
    // solo el resumen del cobro.
    Object.defineProperty(venta['lineasPagoRef'], 'montoEfectivo', { value: () => montoEfectivo });
    venta['montoEfectivo'].set(montoEfectivo);
    venta['recibidoEfectivo'].set(recibido);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const resumen = document.querySelector<HTMLElement>('[role="dialog"] .venta__cobro-resumen');
    const efectivo = document.querySelector<HTMLElement>('[role="dialog"] .venta__cobro-efectivo');
    const filas = Object.fromEntries([...(resumen?.querySelectorAll('dt') ?? []), ...(efectivo?.querySelectorAll('dt') ?? [])].map((dt) => [dt.textContent?.trim(), dt.nextElementSibling?.textContent?.trim()]));
    return { resumen: efectivo, filas };
  }

  afterEach(() => document.querySelectorAll('.cdk-overlay-container').forEach((el) => (el.innerHTML = '')));

  it('muestra el cambio destacado junto al total y el pendiente', async () => {
    const { resumen, filas } = await abrirCobro(100, 150);
    expect(Object.keys(filas)).toEqual(['Total', 'Pagado', 'Pendiente', 'Cambio']);
    expect(filas['Cambio']).toBe('$50.00');
    expect(resumen?.querySelector('.venta__cobro-cambio')).not.toBeNull();
  });

  it('si el efectivo no alcanza dice cuánto falta, sin un cambio negativo', async () => {
    const { resumen, filas } = await abrirCobro(100, 80);
    expect(filas['Falta']).toBe('$20.00');
    expect(filas['Cambio']).toBeUndefined();
    expect(resumen?.textContent).not.toContain('-$');
    expect(resumen?.querySelector('.venta__cobro-cambio--insuficiente')).not.toBeNull();
  });

  it('sin efectivo recibido no muestra cambio', async () => {
    const { filas } = await abrirCobro(100, null);
    expect(Object.keys(filas)).toEqual(['Total', 'Pagado', 'Pendiente']);
  });
});
