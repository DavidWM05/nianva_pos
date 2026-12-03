import { TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { DevolucionService } from '@nianva/domain-devoluciones';
import { MetodoPagoService, Venta, VentaService } from '@nianva/domain-tpv';
import { ToastService } from '@nianva/ui-shared';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { BUSCADOR_PRODUCTO, BUSCADOR_VARIANTE_DE_PRODUCTO } from '../../../../core/buscadores-entidad.tokens';
import { proveedoresDePantalla } from '../../../../testing/proveedores-pantalla';
import { DevolucionesRegistroComponent } from './devoluciones-registro.component';

const venta: Venta = {
  id: '01J00000000000000000000055',
  folio: 'V-1-55',
  fecha: '2026-07-01T10:00:00.000000Z',
  cliente: { id: '01J00000000000000000000009', nombre: 'Publico General' },
  total: '120.00',
  descuento_cupon: '0.00',
  descuento_manual: '0.00',
  abono_previo: '0.00',
  estado: 'completada',
  motivo_anulacion: null,
  fecha_anulacion: null,
  es_venta_sombra: false,
  detalles: [
    {
      id: '01J00000000000000000000001',
      variante_id: 5,
      variante: { id: 5, nombre: 'M', producto_nombre: 'Camisa' },
      cantidad: '1.000',
      precio_unitario: '120.00',
      descuento_aplicado: '0.00',
      subtotal: '120.00',
    },
  ],
};

describe('caracterizacion de DevolucionesRegistroComponent', () => {
  it('mantiene items_nuevos, con presentacion, en el cuerpo que se registra', async () => {
    const devolucionService = { registrar: vi.fn().mockReturnValue(of({ devolucion: { id: 99 }, notaCredito: null })) };
    await TestBed.configureTestingModule({
      imports: [DevolucionesRegistroComponent],
      providers: [
        ...proveedoresDePantalla(),
        provideAnimationsAsync(),
        provideRouter([]),
        { provide: VentaService, useValue: { obtener: vi.fn().mockReturnValue(of(venta)), buscarPorFolio: vi.fn(), cotizar: vi.fn().mockReturnValue(of({ items: [], subtotal: 0 })) } },
        { provide: DevolucionService, useValue: devolucionService },
        { provide: MetodoPagoService, useValue: { listar: vi.fn().mockReturnValue(of([])) } },
        { provide: ToastService, useValue: { success: vi.fn(), error: vi.fn() } },
        { provide: BUSCADOR_PRODUCTO, useValue: { buscar: vi.fn().mockReturnValue(of([])), obtener: vi.fn() } },
        { provide: BUSCADOR_VARIANTE_DE_PRODUCTO, useValue: { hijosDe: vi.fn().mockReturnValue(of([])) } },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { paramMap: convertToParamMap({}), queryParamMap: convertToParamMap({ venta_id: venta.id }) },
          },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(DevolucionesRegistroComponent);
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    fixture.detectChanges();

    fixture.componentInstance.cambiarTipo('cambio');
    fixture.componentInstance.actualizarCantidadDevuelta(0, 1);
    fixture.componentInstance.onLineasNuevasCambio({
      items: [{ variante_id: 7, presentacion_id: 9, cantidad: 1 }],
      subtotal: 120,
    });
    fixture.componentInstance.registrarDevolucion();

    expect(devolucionService.registrar).toHaveBeenCalledWith(
      expect.objectContaining({
        items_nuevos: [{ variante_id: 7, presentacion_id: 9, cantidad: 1 }],
      }),
      expect.any(String),
      undefined,
    );
  });
});
