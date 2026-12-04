import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideRouter } from '@angular/router';
import { CajaActual, CajaService, CuponValidacionService, MetodoPagoService, VentaService } from '@nianva/domain-tpv';
import { NotaCreditoService } from '@nianva/domain-notas-credito';
import { ToastService } from '@nianva/ui-shared';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { BUSCADOR_CLIENTE, BUSCADOR_PRODUCTO, BUSCADOR_VARIANTE_DE_PRODUCTO } from '../../../../core/buscadores-entidad.tokens';
import { LineasPagoComponent } from '../../lineas-pago/lineas-pago.component';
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

describe('caracterizacion de VentaComponent', () => {
  let fixture: ComponentFixture<VentaComponent>;
  let ventaService: { cotizar: ReturnType<typeof vi.fn>; registrar: ReturnType<typeof vi.fn> };

  async function crear(): Promise<void> {
    ventaService = {
      cotizar: vi.fn().mockReturnValue(of({ items: [], subtotal: 0 })),
      registrar: vi.fn().mockReturnValue(of({ id: '01J00000000000000000000199', folio: 'V-1-1', total: '200.00' })),
    };

    await TestBed.configureTestingModule({
      imports: [VentaComponent],
      providers: [
        provideAnimationsAsync(),
        provideRouter([]),
        { provide: CajaService, useValue: { actual: vi.fn().mockReturnValue(of(cajaAbierta)) } },
        { provide: VentaService, useValue: ventaService },
        { provide: NotaCreditoService, useValue: { activasPorCliente: vi.fn().mockReturnValue(of([])) } },
        { provide: MetodoPagoService, useValue: { listar: vi.fn().mockReturnValue(of([{ id: 1, nombre: 'Efectivo', tipo: 'efectivo' }])) } },
        { provide: CuponValidacionService, useValue: { validar: vi.fn() } },
        { provide: ToastService, useValue: { success: vi.fn(), error: vi.fn(), warn: vi.fn() } },
        { provide: BUSCADOR_CLIENTE, useValue: { buscar: vi.fn().mockReturnValue(of([{ id: '01J00000000000000000000009', nombre: 'Publico General' }])), obtener: vi.fn().mockReturnValue(of({ id: '01J00000000000000000000009', nombre: 'Publico General' })) } },
        { provide: BUSCADOR_PRODUCTO, useValue: { buscar: vi.fn().mockReturnValue(of([])), obtener: vi.fn() } },
        { provide: BUSCADOR_VARIANTE_DE_PRODUCTO, useValue: { hijosDe: vi.fn().mockReturnValue(of([])) } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(VentaComponent);
    fixture.detectChanges();
  }

  async function pagar(total: number): Promise<void> {
    fixture.componentInstance['abrirCobro']();
    fixture.detectChanges();
    await fixture.whenStable();
    const pagos: LineasPagoComponent = fixture.componentInstance['lineasPagoRef'];
    pagos.actualizarMetodoPago(0, 1);
    pagos.actualizarMontoPago(0, total);
    fixture.detectChanges();
  }

  it('mantiene el payload de F9 con variantes, presentacion, cliente y pagos', async () => {
    await crear();
    fixture.componentInstance.onClienteSeleccionado('01J00000000000000000000009');
    fixture.componentInstance.onLineasCambio({
      items: [
        { variante_id: 5, cantidad: 2 },
        { variante_id: 6, presentacion_id: 8, cantidad: 1 },
      ],
      subtotal: 200,
    });
    await pagar(200);

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'F9' }));

    expect(ventaService.registrar).toHaveBeenCalledWith(
      {
        cliente_id: '01J00000000000000000000009',
        items: [
          { variante_id: 5, cantidad: 2 },
          { variante_id: 6, presentacion_id: 8, cantidad: 1 },
        ],
        pagos: [{ metodo_pago_id: 1, monto: 200 }],
        cupon_codigo: null,
        gift_card_codigo: null,
        nota_credito_id: null,
      },
      expect.any(String),
      undefined,
    );
  });
});
