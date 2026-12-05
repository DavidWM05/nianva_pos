import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideRouter } from '@angular/router';
import { NotaCreditoService } from '@nianva/domain-notas-credito';
import { CajaActual, CajaService, CuponValidacionService, MetodoPagoService, VentaService } from '@nianva/domain-tpv';
import { ToastService } from '@nianva/ui-shared';
import { of, throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { BUSCADOR_CLIENTE, BUSCADOR_PRODUCTO, BUSCADOR_VARIANTE_DE_PRODUCTO } from '../../../../core/buscadores-entidad.tokens';
import { ImprimirDocumentoService } from '../../../../core/impresos/imprimir-documento.service';
import { AutorizacionSupervisorService } from '../../../../core/supervisor/autorizacion-supervisor.service';
import { ulidDePrueba } from '../../../../testing/ulid-de-prueba';
import { VentaComponent } from './venta.component';

const abierta: CajaActual = {
  sesion: { id: ulidDePrueba(1), folio: 'C-1-1', sucursal_id: 1, usuario_id: 1, monto_apertura: '0.00', monto_cierre: null, total_ventas_sistema: null, diferencia: null, fecha_apertura: '2026-12-03T10:00:00Z', fecha_cierre: null, estado: 'abierta' },
  resumen: { ventas_count: 0, total_ventas: '0.00', total_gastos: '0.00' },
  permisos: { abrir: true, cerrar: true, gastos_ver: true, gastos_crear: true },
};
const cerrada: CajaActual = { sesion: null, resumen: null, permisos: abierta.permisos };

describe('Cierre remoto de caja H5-6', () => {
  let fixture: ComponentFixture<VentaComponent>;
  let registrar: ReturnType<typeof vi.fn>;

  async function crear(actual: ReturnType<typeof vi.fn>): Promise<VentaComponent> {
    registrar = vi.fn();
    await TestBed.configureTestingModule({
      imports: [VentaComponent],
      providers: [
        provideAnimationsAsync(), provideRouter([]),
        { provide: CajaService, useValue: { actual } },
        { provide: VentaService, useValue: { cotizar: vi.fn().mockReturnValue(of({ items: [], subtotal: 0 })), registrar } },
        { provide: NotaCreditoService, useValue: { activasPorCliente: vi.fn().mockReturnValue(of([])) } },
        { provide: MetodoPagoService, useValue: { listar: vi.fn().mockReturnValue(of([{ id: 1, nombre: 'Efectivo', tipo: 'efectivo' }])) } },
        { provide: CuponValidacionService, useValue: { validar: vi.fn() } },
        { provide: ToastService, useValue: { success: vi.fn(), error: vi.fn(), warn: vi.fn() } },
        { provide: ImprimirDocumentoService, useValue: { disponible: false, imprimiendo: signal(false), imprimir: vi.fn() } },
        { provide: BUSCADOR_PRODUCTO, useValue: { buscar: vi.fn().mockReturnValue(of([])), obtener: vi.fn() } },
        { provide: BUSCADOR_VARIANTE_DE_PRODUCTO, useValue: { hijosDe: vi.fn().mockReturnValue(of([])) } },
        { provide: BUSCADOR_CLIENTE, useValue: { buscar: vi.fn().mockReturnValue(of([{ id: ulidDePrueba(9), nombre: 'Publico General' }])), obtener: vi.fn().mockReturnValue(of({ id: ulidDePrueba(9), nombre: 'Publico General' })) } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(VentaComponent);
    document.body.appendChild(fixture.nativeElement);
    fixture.componentInstance['ventaEnCurso'].lineas.set([{ variante_id: 5, cantidad: 1, etiqueta: 'Producto' }]);
    fixture.detectChanges();
    fixture.componentInstance.onLineasCambio({ items: [{ variante_id: 5, cantidad: 1 }], subtotal: 200 });
    fixture.detectChanges();
    return fixture.componentInstance;
  }

  it('si la caja se cerró al abrir el cobro, bloquea y conserva el carrito', async () => {
    const actual = vi.fn().mockReturnValueOnce(of(abierta)).mockReturnValueOnce(of(cerrada));
    const venta = await crear(actual);
    venta['abrirCobro']();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(venta['cajaBloqueada']()).toBe(true);
    expect(venta['cobroAbierto']()).toBe(true);
    expect(venta['cajaAbierta']()).not.toBeNull();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('La caja se cerró o no está disponible.');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Producto');
    const registrarBoton = [...document.querySelectorAll<HTMLButtonElement>('[role="dialog"] button')].find((b) => b.textContent?.includes('Registrar venta'));
    expect(registrarBoton?.disabled).toBe(true);
  });

  it('mantiene el registro a través del supervisor existente', async () => {
    const venta = await crear(vi.fn().mockReturnValue(of(abierta)));
    const supervisor = TestBed.inject(AutorizacionSupervisorService);
    const ejecutar = vi.spyOn(supervisor, 'ejecutar').mockImplementation((_intento, _solicitud, operacion) => operacion('llave', 'token'));
    venta['abrirCobro']();
    fixture.detectChanges();
    venta['pagosActuales'].set([{ metodo_pago_id: 1, monto: 200 }]);
    venta['pagoCuadra'].set(true);
    registrar.mockReturnValue(of({ id: ulidDePrueba(7), folio: 'V-1-7', total: '200.00' } as never));
    venta.registrarVenta();
    expect(ejecutar).toHaveBeenCalled();
  });

  it('si registrar responde caja_no_abierta, bloquea y conserva el carrito', async () => {
    const venta = await crear(vi.fn().mockReturnValue(of(abierta)));
    venta['abrirCobro']();
    fixture.detectChanges();
    venta['pagosActuales'].set([{ metodo_pago_id: 1, monto: 200 }]);
    venta['pagoCuadra'].set(true);
    registrar.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 422, error: { error_code: 'caja_no_abierta' } })));
    venta.registrarVenta();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(venta['cajaBloqueada']()).toBe(true);
    expect(venta['cobroAbierto']()).toBe(true);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('La caja se cerró o no está disponible.');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Producto');
    const registrarBoton = [...document.querySelectorAll<HTMLButtonElement>('[role="dialog"] button')].find((b) => b.textContent?.includes('Registrar venta'));
    expect(registrarBoton?.disabled).toBe(true);
  });

  // UI19-H5-6: el modal deja el carrito con aria-hidden, así que el acceso a Caja va dentro del cobro.
  it('con la caja cerrada, el cobro ofrece Ir a Caja dentro del modal', async () => {
    const actual = vi.fn().mockReturnValueOnce(of(abierta)).mockReturnValueOnce(of(cerrada));
    const venta = await crear(actual);
    venta['abrirCobro']();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const enlace = [...document.querySelectorAll<HTMLAnchorElement>('[role="dialog"] a')].find((a) => a.textContent?.includes('Ir a Caja'));
    expect(enlace?.getAttribute('href')).toBe('/tpv/caja');
  });
});
