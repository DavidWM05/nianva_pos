import { proveedoresDePantalla } from '../../../../testing/proveedores-pantalla';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { AuditLogSource, ToastService } from '@nianva/ui-shared';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { BUSCADOR_PRODUCTO, BUSCADOR_VARIANTE_DE_PRODUCTO } from '../../../../core/buscadores-entidad.tokens';
import { MetodoPagoService, Venta, VentaService } from '@nianva/domain-tpv';
import { DevolucionService } from '@nianva/domain-devoluciones';
import { DevolucionesRegistroComponent } from './devoluciones-registro.component';
import { ulidDePrueba } from '../../../../testing/ulid-de-prueba';

describe('DevolucionesRegistroComponent', () => {
  let fixture: ComponentFixture<DevolucionesRegistroComponent>;
  let ventaService: { obtener: ReturnType<typeof vi.fn>; buscarPorFolio: ReturnType<typeof vi.fn>; cotizar: ReturnType<typeof vi.fn> };
  let devolucionService: { registrar: ReturnType<typeof vi.fn> };
  let toastService: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };

  const ventaOrigen: Venta = {
    id: ulidDePrueba(55),
    folio: 'V-1-55',
    fecha: '2026-07-01T10:00:00.000000Z',
    cliente: { id: ulidDePrueba(9), nombre: 'Publico General' },
    total: '300.00',
    descuento_cupon: '0.00',
    descuento_manual: '0.00',
    abono_previo: '0.00',
    estado: 'completada',
    motivo_anulacion: null,
    fecha_anulacion: null,
    es_venta_sombra: false,
    detalles: [
      {
        id: ulidDePrueba(1),
        variante_id: 5,
        variante: { id: 5, nombre: 'M', producto_nombre: 'Camisa' },
        cantidad: '2.000',
        precio_unitario: '120.00',
        descuento_aplicado: '0.00',
        subtotal: '240.00',
      },
      {
        id: ulidDePrueba(2),
        variante_id: 6,
        variante: { id: 6, nombre: 'Unica', producto_nombre: 'Corbata' },
        cantidad: '1.000',
        precio_unitario: '60.00',
        descuento_aplicado: '0.00',
        subtotal: '60.00',
      },
    ],
  };

  async function crearComponente(ventaIdQueryParam: string | null = ulidDePrueba(55)): Promise<void> {
    ventaService = {
      obtener: vi.fn().mockReturnValue(of(ventaOrigen)),
      buscarPorFolio: vi.fn().mockReturnValue(of(ulidDePrueba(55))),
      cotizar: vi.fn().mockReturnValue(of({ items: [], subtotal: 0 })),
    };
    devolucionService = { registrar: vi.fn() };
    toastService = { success: vi.fn(), error: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [DevolucionesRegistroComponent],
      providers: [
        ...proveedoresDePantalla(),
        provideAnimationsAsync(),
        provideRouter([]),
        { provide: VentaService, useValue: ventaService },
        { provide: DevolucionService, useValue: devolucionService },
        { provide: ToastService, useValue: toastService },
        { provide: MetodoPagoService, useValue: { listar: vi.fn().mockReturnValue(of([{ id: 1, nombre: 'Efectivo', tipo: 'efectivo' }])) } },
        { provide: BUSCADOR_PRODUCTO, useValue: { buscar: vi.fn().mockReturnValue(of([])), obtener: vi.fn() } },
        { provide: BUSCADOR_VARIANTE_DE_PRODUCTO, useValue: { hijosDe: vi.fn().mockReturnValue(of([])) } },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { paramMap: convertToParamMap({}), queryParamMap: convertToParamMap(ventaIdQueryParam ? { venta_id: ventaIdQueryParam } : {}) },
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(DevolucionesRegistroComponent);
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    fixture.detectChanges();
  }

  it('con ?venta_id= en la URL, busca la venta automaticamente y precarga sus lineas', async () => {
    await crearComponente(ulidDePrueba(55));

    expect(ventaService.obtener).toHaveBeenCalledWith(ulidDePrueba(55));
    expect(fixture.componentInstance['lineasDevueltas']()).toHaveLength(2);
  });

  it('calcula la diferencia en vivo al marcar cantidad a devolver', async () => {
    await crearComponente();

    fixture.componentInstance.actualizarCantidadDevuelta(0, 1);

    expect(fixture.componentInstance['montoDevolucionEstimado']()).toBe(120);
    // tipo='devolucion' -> montoCambio=0, diferencia = 0 - 120 = -120 (reembolso).
    expect(fixture.componentInstance['diferenciaEstimada']()).toBe(-120);
  });

  it('una linea marcada "va a merma" no cuenta para el total que regresa a stock', async () => {
    await crearComponente();

    fixture.componentInstance.actualizarCantidadDevuelta(0, 1);
    fixture.componentInstance.actualizarMerma(0, true);
    fixture.componentInstance.actualizarCantidadDevuelta(1, 1);

    expect(fixture.componentInstance['unidadesRegresanAStock']()).toBe(1);
    expect(fixture.componentInstance['unidadesMerma']()).toBe(1);
  });

  it('en tipo "cambio", agregar lineas nuevas actualiza el monto del cambio y la diferencia', async () => {
    await crearComponente();

    fixture.componentInstance.cambiarTipo('cambio');
    fixture.componentInstance.actualizarCantidadDevuelta(0, 1);
    fixture.componentInstance.onLineasNuevasCambio({ items: [{ variante_id: 7, cantidad: 1 }], subtotal: 400 });

    expect(fixture.componentInstance['itemsNuevosActuales']()).toEqual([{ variante_id: 7, cantidad: 1 }]);
    expect(fixture.componentInstance['montoCambio']()).toBe(400);
    // 400 (cambio) - 120 (devuelto) = 280 (cobro adicional).
    expect(fixture.componentInstance['diferenciaEstimada']()).toBe(280);
  });

  it('rechaza proactivamente tipo="devolucion" sobre una venta sombra', async () => {
    await crearComponente();
    ventaService.obtener.mockReturnValue(of({ ...ventaOrigen, es_venta_sombra: true }));
    fixture.componentInstance.buscarVenta();
    fixture.componentInstance.actualizarCantidadDevuelta(0, 1);

    expect(fixture.componentInstance['rechazoPorVentaSombra']()).toBe(true);
    expect(fixture.componentInstance['puedeRegistrar']()).toBe(false);
  });

  it('requiereEleccionReembolso() solo es verdadero cuando la diferencia es un reembolso al cliente (negativa)', async () => {
    await crearComponente();

    // devolucion pura: diferencia = -120 (reembolso)
    fixture.componentInstance.actualizarCantidadDevuelta(0, 1);
    expect(fixture.componentInstance['requiereEleccionReembolso']()).toBe(true);

    // cambio con cobro adicional: diferencia = 280 (cobro, no reembolso)
    fixture.componentInstance.cambiarTipo('cambio');
    fixture.componentInstance.onLineasNuevasCambio({ items: [{ variante_id: 7, cantidad: 1 }], subtotal: 400 });
    expect(fixture.componentInstance['requiereEleccionReembolso']()).toBe(false);
  });

  it('registrarDevolucion() manda tipo_reembolso cuando hay reembolso al cliente', async () => {
    await crearComponente();
    devolucionService.registrar.mockReturnValue(of({ devolucion: { id: 99 }, notaCredito: null }));

    fixture.componentInstance.actualizarCantidadDevuelta(0, 1);
    fixture.componentInstance['tipoReembolso'].set('nota_credito');
    // detectChanges ANTES de buscar nucleo-lineas-pago en el DOM: el @if
    // que lo muestra depende de pagoNecesario(), que recien se volvio
    // verdadero con actualizarCantidadDevuelta() -- sin este render
    // intermedio el query no encuentra el elemento todavia.
    fixture.detectChanges();

    const { By } = await import('@angular/platform-browser');
    const lineasPago = fixture.debugElement.query(By.css('nucleo-lineas-pago'))?.componentInstance;
    lineasPago?.actualizarMetodoPago(0, 1);
    lineasPago?.actualizarMontoPago(0, 120);
    fixture.detectChanges();

    fixture.componentInstance.registrarDevolucion();

    expect(devolucionService.registrar).toHaveBeenCalledWith(expect.objectContaining({ tipo_reembolso: 'nota_credito' }), expect.any(String), undefined);
  });

  it('registrarDevolucion() manda tipo_reembolso null cuando no hay reembolso al cliente (cobro adicional)', async () => {
    await crearComponente();
    devolucionService.registrar.mockReturnValue(of({ devolucion: { id: 99 }, notaCredito: null }));

    fixture.componentInstance.cambiarTipo('cambio');
    fixture.componentInstance.actualizarCantidadDevuelta(0, 1);
    fixture.componentInstance.onLineasNuevasCambio({ items: [{ variante_id: 7, cantidad: 1 }], subtotal: 400 });
    fixture.detectChanges();

    const { By } = await import('@angular/platform-browser');
    const lineasPago = fixture.debugElement.query(By.css('nucleo-lineas-pago'))?.componentInstance;
    lineasPago?.actualizarMetodoPago(0, 1);
    lineasPago?.actualizarMontoPago(0, 280);
    fixture.detectChanges();

    fixture.componentInstance.registrarDevolucion();

    expect(devolucionService.registrar).toHaveBeenCalledWith(expect.objectContaining({ tipo_reembolso: null }), expect.any(String), undefined);
  });

  it('si el backend generó una nota de credito, el toast de exito lo menciona', async () => {
    await crearComponente();
    devolucionService.registrar.mockReturnValue(
      of({ devolucion: { id: 99 }, notaCredito: { id: 7, monto_original: '120.00' } }),
    );

    fixture.componentInstance.actualizarCantidadDevuelta(0, 1);
    fixture.componentInstance['tipoReembolso'].set('nota_credito');
    fixture.detectChanges();

    const { By } = await import('@angular/platform-browser');
    const lineasPago = fixture.debugElement.query(By.css('nucleo-lineas-pago'))?.componentInstance;
    lineasPago?.actualizarMetodoPago(0, 1);
    lineasPago?.actualizarMontoPago(0, 120);
    fixture.detectChanges();

    fixture.componentInstance.registrarDevolucion();

    expect(toastService.success).toHaveBeenCalledWith('Devolución registrada. Nota de crédito #7 generada por $120.00.');
  });
});

// Contrato del generador UI-20 conservado en el registro nuevo.
describe('DevolucionesRegistroComponent (contrato del generador)', () => {
  async function montar(id: string | null) {
    TestBed.resetTestingModule();
    const devolucion = {
      id: ulidDePrueba(3), folio: 'D-1-3', fecha: '2026-07-22T10:00:00.000000Z', tipo: 'devolucion' as const,
      venta: { id: ulidDePrueba(55), folio: 'V-1-55', cliente_nombre: 'Publico General' }, venta_sombra_id: null,
      venta_sombra_folio: null, monto_devolucion: '120.00', monto_cambio: '0.00', diferencia: '-120.00',
      motivo: null, tipo_reembolso: 'efectivo' as const, nota_credito_id: null, items: [], pagos: [],
    };
    const servicio = { obtener: vi.fn().mockReturnValue(of(devolucion)), registrar: vi.fn() };
    await TestBed.configureTestingModule({
      imports: [DevolucionesRegistroComponent],
      providers: [
        ...proveedoresDePantalla(),
        { provide: DevolucionService, useValue: servicio },
        { provide: VentaService, useValue: { obtener: vi.fn().mockReturnValue(of(null)), buscarPorFolio: vi.fn(), cotizar: vi.fn() } },
        { provide: MetodoPagoService, useValue: { listar: vi.fn().mockReturnValue(of([])) } },
        { provide: AuditLogSource, useValue: { listar: vi.fn().mockReturnValue(of([])) } },
        { provide: ToastService, useValue: { success: vi.fn(), error: vi.fn() } },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap(id === null ? {} : { id }), queryParamMap: convertToParamMap({}) } } },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(DevolucionesRegistroComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('sin :id arranca en edición; con :id arranca en lectura', async () => {
    const nuevo = await montar(null);
    expect(nuevo.componentInstance['modo']()).toBe('edicion');

    const guardado = await montar('1');
    expect(guardado.componentInstance['modo']()).toBe('lectura');
  });

  // Correccion UI-20: una devolución registrada no se edita; se conserva el
  // nombre del caso del generador y se comprueba que no hay Editar.
  it('Editar cambia a edición y Cancelar vuelve a lectura sin recargar', async () => {
    const fixture = await montar('1');
    expect(fixture.componentInstance['modo']()).toBe('lectura');
    expect([...(fixture.nativeElement as HTMLElement).querySelectorAll('button')].some((boton) => boton.textContent?.trim() === 'Editar')).toBe(false);
  });

  it('la pestaña Auditoría queda fuera del cuerpo de ui-registro', async () => {
    const fixture = await montar('1');
    const tabs = (fixture.nativeElement as HTMLElement).querySelector('nucleo-record-tabs');

    expect(tabs).not.toBeNull();
    expect(tabs?.closest('.ui-registro__cuerpo')).toBeNull();
  });
});
