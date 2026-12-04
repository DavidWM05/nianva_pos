import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideRouter } from '@angular/router';
import { NotaCreditoService } from '@nianva/domain-notas-credito';
import { Sesion, SesionActualService } from '@nianva/domain-sesion';
import { CajaActual, CajaService, CuponValidacionService, MetodoPagoService, Venta, VentaService } from '@nianva/domain-tpv';
import { ToastService } from '@nianva/ui-shared';
import { Observable, Subject, of, throwError } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { BUSCADOR_CLIENTE, BUSCADOR_PRODUCTO, BUSCADOR_VARIANTE_DE_PRODUCTO } from '../../../../core/buscadores-entidad.tokens';
import { ImprimirDocumentoService } from '../../../../core/impresos/imprimir-documento.service';
import { ulidDePrueba } from '../../../../testing/ulid-de-prueba';
import { LineasPagoComponent } from '../../lineas-pago/lineas-pago.component';
import { VentaComponent } from './venta.component';

// UI19-H5-5: casos del cobro en modal. Efectivo y cambio, pago mixto, método predeterminado,
// F4/F9 con el modal cerrado, reabrir sin perder pagos, idempotencia (API-07), impresión y la
// configuración del TPV que decide la confirmación.

const caja: CajaActual = {
  sesion: {
    id: ulidDePrueba(1),
    folio: 'C-1-1',
    sucursal_id: 1,
    usuario_id: 1,
    monto_apertura: '0.00',
    monto_cierre: null,
    total_ventas_sistema: null,
    diferencia: null,
    fecha_apertura: '2026-12-03T10:00:00.000000Z',
    fecha_cierre: null,
    estado: 'abierta',
  },
  resumen: { ventas_count: 0, total_ventas: '0.00', total_gastos: '0.00' },
  permisos: { abrir: true, cerrar: true, gastos_ver: true, gastos_crear: true },
};

const METODOS = [
  { id: 1, nombre: 'Efectivo', tipo: 'efectivo' },
  { id: 2, nombre: 'Tarjeta', tipo: 'tarjeta' },
];

function ventaRegistrada(extra: Partial<Venta> = {}): Venta {
  return { id: ulidDePrueba(7), folio: 'V-1-7', total: '200.00', ...extra } as unknown as Venta;
}

interface Opciones {
  tpv?: Record<string, unknown>;
  imprimir?: () => Observable<void>;
}

describe('Cobro en modal: casos de H5-5', () => {
  let fixture: ComponentFixture<VentaComponent>;
  let registrar: ReturnType<typeof vi.fn>;
  let toast: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn>; warn: ReturnType<typeof vi.fn> };
  let impresion: { disponible: boolean; imprimiendo: ReturnType<typeof signal<boolean>>; imprimir: ReturnType<typeof vi.fn> };

  async function crear(opciones: Opciones = {}): Promise<VentaComponent> {
    registrar = vi.fn();
    toast = { success: vi.fn(), error: vi.fn(), warn: vi.fn() };
    impresion = { disponible: true, imprimiendo: signal(false), imprimir: vi.fn(opciones.imprimir ?? (() => of(undefined))) };

    await TestBed.configureTestingModule({
      imports: [VentaComponent],
      providers: [
        provideAnimationsAsync(),
        provideRouter([]),
        { provide: CajaService, useValue: { actual: vi.fn().mockReturnValue(of(caja)) } },
        { provide: VentaService, useValue: { cotizar: vi.fn().mockReturnValue(of({ items: [], subtotal: 0 })), registrar } },
        { provide: NotaCreditoService, useValue: { activasPorCliente: vi.fn().mockReturnValue(of([])) } },
        { provide: MetodoPagoService, useValue: { listar: vi.fn().mockReturnValue(of(METODOS)) } },
        { provide: CuponValidacionService, useValue: { validar: vi.fn() } },
        { provide: ToastService, useValue: toast },
        { provide: ImprimirDocumentoService, useValue: impresion },
        { provide: BUSCADOR_PRODUCTO, useValue: { buscar: vi.fn().mockReturnValue(of([])), obtener: vi.fn() } },
        { provide: BUSCADOR_VARIANTE_DE_PRODUCTO, useValue: { hijosDe: vi.fn().mockReturnValue(of([])) } },
        {
          provide: BUSCADOR_CLIENTE,
          useValue: {
            buscar: vi.fn().mockReturnValue(of([{ id: ulidDePrueba(9), nombre: 'Publico General' }])),
            obtener: vi.fn().mockReturnValue(of({ id: ulidDePrueba(9), nombre: 'Publico General' })),
          },
        },
      ],
    }).compileComponents();

    if (opciones.tpv) {
      TestBed.inject(SesionActualService).establecer({ permisos: [], modulos_activos: [], tpv: opciones.tpv } as unknown as Sesion);
    }

    fixture = TestBed.createComponent(VentaComponent);
    document.body.appendChild(fixture.nativeElement);
    fixture.detectChanges();
    fixture.componentInstance.onLineasCambio({ items: [{ variante_id: 5, cantidad: 2 }], subtotal: 200 });
    fixture.detectChanges();
    return fixture.componentInstance;
  }

  async function estabilizar(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  async function abrirCobro(venta: VentaComponent): Promise<LineasPagoComponent> {
    venta['abrirCobro']();
    await estabilizar();
    return venta['lineasPagoRef'];
  }

  async function cerrarCobro(venta: VentaComponent): Promise<void> {
    venta['cobroAbierto'].set(false);
    await estabilizar();
    await new Promise((resolver) => setTimeout(resolver, 300));
    await estabilizar();
  }

  function pagar(lineasPago: LineasPagoComponent, pagos: { metodo: number; monto: number }[]): void {
    pagos.forEach((pago, indice) => {
      if (indice > 0) lineasPago.agregarLineaPago();
      lineasPago.actualizarMetodoPago(indice, pago.metodo);
      lineasPago.actualizarMontoPago(indice, pago.monto);
    });
    fixture.detectChanges();
  }

  const dialogo = (): Element | null => document.querySelector('[role="dialog"]');

  afterEach(async () => {
    TestBed.inject(MatDialog).closeAll();
    await new Promise((resolver) => setTimeout(resolver, 300));
    (fixture?.nativeElement as HTMLElement | undefined)?.remove();
    vi.restoreAllMocks();
  });

  it('efectivo con cambio: el recibido viaja en el pago y el cambio es recibido menos efectivo', async () => {
    const venta = await crear();
    pagar(await abrirCobro(venta), [{ metodo: 1, monto: 200 }]);
    venta['recibidoEfectivo'].set(300);
    await estabilizar();

    expect(venta['cambioEfectivo']()).toBe(100);
    expect(venta['puedeRegistrar']()).toBe(true);
    expect(venta['pagosActuales']()).toEqual([{ metodo_pago_id: 1, monto: 200, efectivo_recibido: 300 }]);
  });

  it('recibido insuficiente bloquea el registro y explica por qué', async () => {
    const venta = await crear();
    pagar(await abrirCobro(venta), [{ metodo: 1, monto: 200 }]);
    venta['recibidoEfectivo'].set(150);
    await estabilizar();

    expect(venta['puedeRegistrar']()).toBe(false);
    expect(venta['mensajeBloqueo']()).toBe('El efectivo recibido es menor que el monto en efectivo.');
  });

  it('pago mixto: el cambio sale solo del efectivo y la tarjeta no lleva recibido', async () => {
    const venta = await crear();
    pagar(await abrirCobro(venta), [
      { metodo: 1, monto: 50 },
      { metodo: 2, monto: 150 },
    ]);
    venta['recibidoEfectivo'].set(100);
    await estabilizar();

    expect(venta['cambioEfectivo']()).toBe(50);
    expect(venta['pagosActuales']()).toEqual([
      { metodo_pago_id: 1, monto: 50, efectivo_recibido: 100 },
      { metodo_pago_id: 2, monto: 150 },
    ]);
  });

  it('dos pagos en efectivo: el recibido se reparte para que el cambio total no se duplique', async () => {
    const venta = await crear();
    pagar(await abrirCobro(venta), [
      { metodo: 1, monto: 120 },
      { metodo: 1, monto: 80 },
    ]);
    venta['recibidoEfectivo'].set(250);
    await estabilizar();

    const pagos = venta['pagosActuales']();
    const cambioPorPago = pagos.map((p) => (p.efectivo_recibido ?? p.monto) - p.monto);
    expect(cambioPorPago.reduce((a, b) => a + b, 0)).toBe(50);
    expect(venta['cambioEfectivo']()).toBe(50);
  });

  it('el primer pago arranca con el método predeterminado de la configuración', async () => {
    const venta = await crear({ tpv: { metodo_pago_predeterminado_id: 2 } });
    const lineasPago = await abrirCobro(venta);

    expect(lineasPago['pagos']()[0].metodo_pago_id).toBe(2);
  });

  it('F9 con el pago cuadrado y el modal cerrado abre el cobro y no registra', async () => {
    const venta = await crear();
    pagar(await abrirCobro(venta), [{ metodo: 1, monto: 200 }]);
    await cerrarCobro(venta);
    expect(dialogo()).toBeNull();

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'F9' }));
    await estabilizar();

    expect(registrar).not.toHaveBeenCalled();
    expect(dialogo()).not.toBeNull();
  });

  it('con el modal abierto y el pago cuadrado, F9 registra', async () => {
    const venta = await crear();
    registrar.mockReturnValue(of(ventaRegistrada()));
    pagar(await abrirCobro(venta), [{ metodo: 1, monto: 200 }]);

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'F9' }));
    await estabilizar();

    expect(registrar).toHaveBeenCalledTimes(1);
  });

  it('reabrir el modal muestra los pagos capturados y el cobro sigue cuadrando', async () => {
    const venta = await crear();
    pagar(await abrirCobro(venta), [
      { metodo: 1, monto: 50 },
      { metodo: 2, monto: 150 },
    ]);
    venta['recibidoEfectivo'].set(100);
    await estabilizar();
    await cerrarCobro(venta);
    expect(document.querySelector('nucleo-lineas-pago')).toBeNull();

    const reabierto = await abrirCobro(venta);
    await estabilizar();

    // ui-modal proyecta su contenido: LineasPago vive con la página y solo sale del DOM al cerrar.
    // Lo que importa es que al volver se vean los mismos pagos.
    const montos = [...document.querySelectorAll<HTMLInputElement>('nucleo-lineas-pago input[type="number"]')].map((i) => i.value);
    expect(montos).toEqual(['50', '150']);
    expect(reabierto['pagos']()).toEqual([
      { metodo_pago_id: 1, monto: 50 },
      { metodo_pago_id: 2, monto: 150 },
    ]);
    expect(venta['pagoCuadra']()).toBe(true);
    expect(venta['cambioEfectivo']()).toBe(50);
    expect(venta['puedeRegistrar']()).toBe(true);
  });

  it('la venta siguiente no hereda el efectivo recibido de la anterior', async () => {
    const venta = await crear();
    registrar.mockReturnValue(of(ventaRegistrada()));
    pagar(await abrirCobro(venta), [{ metodo: 1, monto: 200 }]);
    venta['recibidoEfectivo'].set(300);
    await estabilizar();

    venta.registrarVenta();
    await estabilizar();
    venta.nuevaVenta();
    await estabilizar();

    expect(venta['recibidoEfectivo']()).toBeNull();
  });

  it('una nota de crédito vencida se explica por su error_code', async () => {
    const venta = await crear();
    registrar.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 422, error: { error_code: 'nota_credito_expirada', message: 'otro texto' } })),
    );
    pagar(await abrirCobro(venta), [{ metodo: 1, monto: 200 }]);

    venta.registrarVenta();
    await estabilizar();

    expect(toast.error).toHaveBeenCalledWith('La nota de crédito está vencida. Elige otra o retírala.');
    expect(venta['ventaRegistrada']()).toBeNull();
  });

  it('doble clic mientras envía no registra dos veces', async () => {
    const venta = await crear();
    const respuesta = new Subject<Venta>();
    registrar.mockReturnValue(respuesta);
    pagar(await abrirCobro(venta), [{ metodo: 1, monto: 200 }]);

    venta.registrarVenta();
    venta.registrarVenta();

    expect(registrar).toHaveBeenCalledTimes(1);
    respuesta.next(ventaRegistrada());
    respuesta.complete();
  });

  it('tras un resultado incierto, el reintento usa la misma llave', async () => {
    const venta = await crear();
    registrar
      .mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 0 })))
      .mockReturnValueOnce(of(ventaRegistrada()));
    pagar(await abrirCobro(venta), [{ metodo: 1, monto: 200 }]);

    venta.registrarVenta();
    await estabilizar();
    venta.registrarVenta();
    await estabilizar();

    expect(registrar).toHaveBeenCalledTimes(2);
    expect(registrar.mock.calls[1][1]).toBe(registrar.mock.calls[0][1]);
  });

  it('la confirmación muestra el cambio que devuelve el servidor en metodos_pago', async () => {
    const venta = await crear();
    registrar.mockReturnValue(
      of(ventaRegistrada({ metodos_pago: [{ metodo_pago_id: 1, nombre: 'Efectivo', monto: '200.00', efectivo_recibido: '300.00', cambio: '100.00' }] })),
    );
    pagar(await abrirCobro(venta), [{ metodo: 1, monto: 200 }]);

    venta.registrarVenta();
    await estabilizar();

    expect((fixture.nativeElement as HTMLElement).querySelector('.venta__confirmacion')?.textContent).toContain('Cambio: $100.00');
  });

  it('reimprimir pide otra impresión sin registrar otra venta y avisa «Impresión solicitada»', async () => {
    const venta = await crear();
    registrar.mockReturnValue(of(ventaRegistrada()));
    pagar(await abrirCobro(venta), [{ metodo: 1, monto: 200 }]);
    venta.registrarVenta();
    await estabilizar();

    const registrada = venta['ventaRegistrada']() as Venta;
    venta.imprimirTicket(registrada);
    venta.imprimirTicket(registrada);

    expect(registrar).toHaveBeenCalledTimes(1);
    expect(impresion.imprimir).toHaveBeenCalledTimes(2);
    expect(toast.success).toHaveBeenCalledWith('Impresión solicitada.');
  });

  it('un error de impresión se avisa y no repite la venta', async () => {
    const venta = await crear({ imprimir: () => throwError(() => new Error('sin impresora')) });
    registrar.mockReturnValue(of(ventaRegistrada()));
    pagar(await abrirCobro(venta), [{ metodo: 1, monto: 200 }]);
    venta.registrarVenta();
    await estabilizar();

    venta.imprimirTicket(venta['ventaRegistrada']() as Venta);

    expect(toast.error).toHaveBeenCalledWith('No se pudo solicitar la impresión.');
    expect(toast.success).not.toHaveBeenCalledWith('Impresión solicitada.');
    expect(registrar).toHaveBeenCalledTimes(1);
  });

  it('con mostrar_confirmacion en false vuelve a una venta nueva con el folio en un aviso', async () => {
    const venta = await crear({ tpv: { mostrar_confirmacion: false } });
    registrar.mockReturnValue(of(ventaRegistrada()));
    pagar(await abrirCobro(venta), [{ metodo: 1, monto: 200 }]);

    venta.registrarVenta();
    await estabilizar();

    expect(venta['ventaRegistrada']()).toBeNull();
    expect(toast.success).toHaveBeenCalledWith('Venta V-1-7 registrada.');
  });

  it('al registrar se cierra el cobro y la confirmación queda accesible', async () => {
    const venta = await crear();
    registrar.mockReturnValue(of(ventaRegistrada()));
    pagar(await abrirCobro(venta), [{ metodo: 1, monto: 200 }]);

    venta.registrarVenta();
    await estabilizar();
    await new Promise((resolver) => setTimeout(resolver, 300));
    await estabilizar();

    // Un overlay que sobrevive marca el resto de la página con aria-hidden y esconde la confirmación.
    expect(dialogo()).toBeNull();
    const encabezado = (fixture.nativeElement as HTMLElement).querySelector('.venta__confirmacion h2');
    expect(encabezado?.closest('[aria-hidden="true"]')).toBeNull();
  });

  it('los controles del cobro son táctiles aunque el modal se dibuje fuera de la venta (UI-04)', async () => {
    const venta = await crear();
    await abrirCobro(venta);

    const registrarBoton = [...document.querySelectorAll<HTMLElement>('[role="dialog"] button')].find((b) =>
      b.textContent?.includes('Registrar venta'),
    );
    const metodo = document.querySelector('[role="dialog"] nucleo-lineas-pago');
    expect(registrarBoton?.closest('.ui-tactil')).not.toBeNull();
    expect(metodo?.closest('.ui-tactil')).not.toBeNull();
  });

  it('con impresion_automatica, imprime aunque no se muestre la confirmación', async () => {
    const venta = await crear({ tpv: { mostrar_confirmacion: false, impresion_automatica: true } });
    registrar.mockReturnValue(of(ventaRegistrada()));
    pagar(await abrirCobro(venta), [{ metodo: 1, monto: 200 }]);

    venta.registrarVenta();
    await estabilizar();

    expect(impresion.imprimir).toHaveBeenCalledTimes(1);
  });
});
