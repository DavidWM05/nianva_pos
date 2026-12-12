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

const caja: CajaActual = { sesion: { id: '01J00000000000000000000100', folio: 'C1', sucursal_id: 1, usuario_id: 1, monto_apertura: '0', monto_cierre: null, total_ventas_sistema: null, diferencia: null, fecha_apertura: '2026-01-01T00:00:00Z', fecha_cierre: null, estado: 'abierta' }, resumen: null, permisos: { abrir: true, cerrar: true, gastos_ver: true, gastos_crear: true } };

describe('Ajustes del cobro del TPV', () => {
  async function abrirCobro() {
    await TestBed.configureTestingModule({ imports: [VentaComponent], providers: [
      provideAnimationsAsync(), provideRouter([]),
      { provide: ConfirmDialogService, useValue: { confirm: vi.fn() } },
      { provide: PantallaService, useValue: { angosta: signal(false), ventaAngosta: signal(false) } },
      { provide: CajaService, useValue: { actual: vi.fn().mockReturnValue(of(caja)) } },
      { provide: VentaService, useValue: { cotizar: vi.fn().mockReturnValue(of({ items: [], subtotal: 100 })), registrar: vi.fn() } },
      { provide: NotaCreditoService, useValue: { activasPorCliente: vi.fn().mockReturnValue(of([])) } },
      { provide: MetodoPagoService, useValue: { listar: vi.fn().mockReturnValue(of([{ id: 1, nombre: 'Efectivo', tipo: 'efectivo' }, { id: 2, nombre: 'Tarjeta', tipo: 'tarjeta' }])) } },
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
    const lineas = venta['lineasPagoRef'];
    async function valor(etiqueta: string) {
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
      const fila = [...document.querySelectorAll('[role="dialog"] :is(.venta__cobro-resumen, .venta__cobro-efectivo) dt')]
        .find((dt) => dt.textContent?.trim() === etiqueta);
      return fila?.nextElementSibling?.textContent?.trim();
    }
    return { venta, lineas, valor };
  }

  afterEach(() => document.querySelectorAll('.cdk-overlay-container').forEach((el) => (el.innerHTML = '')));

  it('propone el objetivo al elegir efectivo en una línea vacía', async () => {
    const { venta, lineas } = await abrirCobro();

    lineas.actualizarMetodoPago(0, 1);

    expect(venta['pagosActuales']()).toEqual([{ metodo_pago_id: 1, monto: 100 }]);
  });

  it('conserva un monto escrito y propone efectivo solo en otra línea vacía', async () => {
    const { venta, lineas } = await abrirCobro();

    lineas.actualizarMontoPago(0, 35);
    lineas.actualizarMetodoPago(0, 1);
    expect(venta['pagosActuales']()).toEqual([{ metodo_pago_id: 1, monto: 35 }]);

    lineas.agregarLineaPago();
    lineas.actualizarMetodoPago(1, 1);
    expect(venta['pagosActuales']().map((pago) => pago.monto)).toEqual([35, 65]);
  });

  it('muestra el cambio correcto al capturar el recibido antes del monto', async () => {
    const { venta, lineas, valor } = await abrirCobro();

    venta['recibidoEfectivo'].set(120);
    expect(await valor('Cambio')).toBeUndefined();
    lineas.actualizarMetodoPago(0, 1);

    expect(await valor('Cambio')).toBe('$20.00');
  });

  it('baja el pendiente con cada pago hasta cero sin cambiar el total', async () => {
    const { lineas, valor } = await abrirCobro();
    expect(await valor('Pendiente')).toBe('$100.00');

    lineas.actualizarMetodoPago(0, 2);
    lineas.actualizarMontoPago(0, 35);
    expect(await valor('Pendiente')).toBe('$65.00');

    lineas.agregarLineaPago();
    lineas.actualizarMetodoPago(1, 2);
    lineas.actualizarMontoPago(1, 65);
    expect(await valor('Pendiente')).toBe('$0.00');
    expect(await valor('Total')).toBe('$100.00');

    lineas.actualizarMontoPago(1, 70);
    expect(await valor('Pendiente')).toBe('$0.00');
  });

  it('propone solo lo que falta cuando ya se capturó un pago con tarjeta', async () => {
    const { venta, lineas } = await abrirCobro();

    lineas.actualizarMetodoPago(0, 2);
    lineas.actualizarMontoPago(0, 35.17);
    lineas.agregarLineaPago();
    lineas.actualizarMetodoPago(1, 1);

    expect(venta['pagosActuales']().map((pago) => pago.monto)).toEqual([35.17, 64.83]);

    lineas.agregarLineaPago();
    lineas.actualizarMetodoPago(2, 1);
    expect(venta['pagosActuales']().map((pago) => pago.monto)).toEqual([35.17, 64.83]);
  });
});
