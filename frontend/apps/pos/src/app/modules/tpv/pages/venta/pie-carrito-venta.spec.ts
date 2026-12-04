import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideRouter } from '@angular/router';
import { ConfirmDialogService } from '@nianva/ui-feedback';
import { PantallaService } from '@nianva/ui-layout';
import { ToastService } from '@nianva/ui-shared';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { BUSCADOR_CLIENTE, BUSCADOR_PRODUCTO, BUSCADOR_VARIANTE_DE_PRODUCTO } from '../../../../core/buscadores-entidad.tokens';
import { NotaCreditoService } from '@nianva/domain-notas-credito';
import { CajaActual, CajaService, CuponValidacionService, MetodoPagoService, VentaService } from '@nianva/domain-tpv';
import { VentaComponent } from './venta.component';
import { ulidDePrueba } from '../../../../testing/ulid-de-prueba';

describe('Pie del carrito de Venta', () => {
  let fixture: ComponentFixture<VentaComponent>;
  let ventaService: { cotizar: ReturnType<typeof vi.fn>; registrar: ReturnType<typeof vi.fn> };
  let notaCreditoService: { activasPorCliente: ReturnType<typeof vi.fn> };
  const confirmar = vi.fn();
  let toastService: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn>; warn: ReturnType<typeof vi.fn> };

  const cajaAbierta: CajaActual = {
    sesion: {
      id: ulidDePrueba(1),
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

  async function crearComponente(estadoCaja: CajaActual = cajaAbierta, angosta = false): Promise<void> {
    ventaService = {
      cotizar: vi.fn().mockReturnValue(of({ items: [], subtotal: 0 })),
      registrar: vi.fn(),
    };
    notaCreditoService = { activasPorCliente: vi.fn().mockReturnValue(of([])) };
    toastService = { success: vi.fn(), error: vi.fn(), warn: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [VentaComponent],
      providers: [
        provideAnimationsAsync(),
        provideRouter([]),
        { provide: ConfirmDialogService, useValue: { confirm: confirmar } },
        { provide: PantallaService, useValue: { ventaAngosta: signal(angosta), angosta: signal(angosta), desdeLg: signal(!angosta) } },
        { provide: CajaService, useValue: { actual: vi.fn().mockReturnValue(of(estadoCaja)) } },
        { provide: VentaService, useValue: ventaService },
        { provide: NotaCreditoService, useValue: notaCreditoService },
        { provide: MetodoPagoService, useValue: { listar: vi.fn().mockReturnValue(of([{ id: 1, nombre: 'Efectivo', tipo: 'efectivo' }, { id: 2, nombre: 'Tarjeta', tipo: 'tarjeta' }])) } },
        { provide: CuponValidacionService, useValue: { validar: vi.fn() } },
        { provide: ToastService, useValue: toastService },
        { provide: BUSCADOR_PRODUCTO, useValue: { buscar: vi.fn().mockReturnValue(of([])), obtener: vi.fn() } },
        { provide: BUSCADOR_VARIANTE_DE_PRODUCTO, useValue: { hijosDe: vi.fn().mockReturnValue(of([])) } },
        {
          provide: BUSCADOR_CLIENTE,
          useValue: {
            buscar: vi.fn().mockReturnValue(of([{ id: 9, nombre: 'Publico General' }])),
            obtener: vi.fn().mockReturnValue(of({ id: 9, nombre: 'Publico General' })),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(VentaComponent);
    fixture.detectChanges();
  }

  it('muestra importe cotizado y descuentos aplicados sin una fila de impuestos', async () => {
    await crearComponente();
    fixture.componentInstance.onLineasCambio({ items: [{ variante_id: 5, cantidad: 1 }], subtotal: 240 });
    fixture.componentInstance['descuentosDeLineas'].set(20);
    fixture.componentInstance['descuentoManual'].set(15);
    fixture.detectChanges();

    const pie = fixture.nativeElement.querySelector('.venta__totales') as HTMLElement;
    expect(pie.textContent).toContain('Subtotal: $240.00');
    expect(pie.textContent).toContain('Descuentos automáticos incluidos: $20.00');
    expect(pie.textContent).toContain('Descuento manual: -$15.00');
    expect(pie.textContent).toContain('Total: $225.00');
    expect(pie.textContent).not.toContain('Impuestos');
  });

  it('mantiene el carrito cerrado al agregar, anuncia el contador y permite abrirlo a mano', async () => {
    await crearComponente(cajaAbierta, true);
    const elemento: HTMLElement = fixture.nativeElement;
    fixture.componentInstance.onLineaAgregada({ variante_id: 5, cantidad: 1, etiqueta: 'Pieza' });
    fixture.detectChanges();

    expect(elemento.querySelector('.venta__carrito')?.getAttribute('aria-hidden')).toBe('true');
    expect(elemento.querySelector('.venta__resumen-fijo [aria-live="polite"]')?.textContent).toContain('1 línea');
    const abrir = elemento.querySelector<HTMLButtonElement>('button[aria-label="Abrir carrito"]');
    abrir?.focus();
    abrir?.click();
    fixture.detectChanges();
    await fixture.whenStable();
    const cerrar = elemento.querySelector<HTMLButtonElement>('button[aria-label="Cerrar carrito"]');
    expect(cerrar).toBe(document.activeElement);
    cerrar?.click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(elemento.querySelector('.venta__carrito')?.getAttribute('aria-hidden')).toBe('true');
    expect(abrir).toBe(document.activeElement);
  });

  it('conserva la venta al rechazar la confirmación y la descarta al aceptar', async () => {
    await crearComponente();
    const venta = fixture.componentInstance;
    venta.onLineaAgregada({ variante_id: 5, cantidad: 1, etiqueta: 'Pieza' });
    fixture.detectChanges();

    confirmar.mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    await venta.cancelarVenta();
    expect(confirmar).toHaveBeenCalledOnce();
    expect(venta['itemsActuales']()).toHaveLength(1);

    await venta.cancelarVenta();
    expect(venta['itemsActuales']()).toHaveLength(0);
  });

  it('separa el encabezado, el contenido y el pie del carrito de escritorio', async () => {
    await crearComponente();
    const raiz: HTMLElement = fixture.nativeElement;
    expect(raiz.querySelector('.venta__cabecera-carrito nucleo-entidad-selector')).not.toBeNull();
    expect(raiz.querySelector('.venta__carrito-contenido nucleo-editor-lineas-producto')).not.toBeNull();
    expect(raiz.querySelector('.venta__pie-carrito .venta__total')?.textContent).toContain('$0.00');
    expect(raiz.querySelector<HTMLElement>('.venta')?.style.getPropertyValue('--venta-carrito-ancho')).toBe('34%');
  });
});
