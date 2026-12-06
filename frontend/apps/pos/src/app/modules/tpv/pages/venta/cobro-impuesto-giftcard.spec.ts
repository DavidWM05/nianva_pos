import { ClienteService } from '@nianva/domain-crm';
import { CuentaCobrarService } from '@nianva/domain-cuentas-cobrar';
import { HttpErrorResponse } from '@angular/common/http';
import { type Provider, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideRouter } from '@angular/router';
import { CajaActual, CajaService, CuponValidacionService, MetodoPagoService, VentaService } from '@nianva/domain-tpv';
import { ConfirmDialogService } from '@nianva/ui-feedback';
import { NotaCreditoService, type NotaCredito } from '@nianva/domain-notas-credito';
import { PantallaService } from '@nianva/ui-layout';
import { ToastService } from '@nianva/ui-shared';
import { GiftCardService } from '@nianva/domain-gift-cards';
import { SesionActualService, type Sesion } from '@nianva/domain-sesion';
import { of, Subject, throwError } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { appRoutes } from '../../../../app.routes';
import { BUSCADOR_CLIENTE, BUSCADOR_PRODUCTO, BUSCADOR_VARIANTE_DE_PRODUCTO } from '../../../../core/buscadores-entidad.tokens';
import { CONSULTA_SALDO_GIFT_CARD } from '../../consulta-saldo-gift-card.token';
import { VentaComponent } from './venta.component';

const caja: CajaActual = { sesion: { id: '01J00000000000000000000100', folio: 'C1', sucursal_id: 1, usuario_id: 1, monto_apertura: '0', monto_cierre: null, total_ventas_sistema: null, diferencia: null, fecha_apertura: '2026-01-01T00:00:00Z', fecha_cierre: null, estado: 'abierta' }, resumen: null, permisos: { abrir: true, cerrar: true, gastos_ver: true, gastos_crear: true } };

function sesionGiftCard(conPermiso: boolean): Sesion {
  return {
    usuario: { id: 1, tenant_id: 1 },
    modulos_activos: ['gift_cards'],
    permisos: conPermiso ? ['gift_cards.consultar_saldo'] : [],
  } as Sesion;
}

describe('IVA, saldo de gift card y objetivo de efectivo', () => {
  async function abrirCobro({ impuesto = '0.00', conConsulta = true, sesion = sesionGiftCard(true) as Sesion | null, proveedorDeRuta = false } = {}) {
    const consultarSaldo = vi.fn(() => of({ saldo: '150.00', utilizable: true }));
    const registrar = vi.fn((_payload: unknown) => of());

    await TestBed.configureTestingModule({ imports: [VentaComponent], providers: [
      provideAnimationsAsync(), provideRouter([]),
      ...(proveedorDeRuta ? [
        ...appRoutes.find((ruta) => ruta.path === 'tpv/venta')!.providers as Provider[],
        { provide: GiftCardService, useValue: { consultarSaldo } },
      ] : conConsulta ? [{ provide: CONSULTA_SALDO_GIFT_CARD, useValue: { consultarSaldo } }] : []),
      { provide: ConfirmDialogService, useValue: { confirm: vi.fn() } },
      { provide: PantallaService, useValue: { angosta: signal(false), ventaAngosta: signal(false) } },
      { provide: CajaService, useValue: { actual: vi.fn().mockReturnValue(of(caja)) } },
      { provide: VentaService, useValue: { cotizar: vi.fn().mockReturnValue(of({ items: [], subtotal: '100.00', impuesto })), registrar } },
      { provide: NotaCreditoService, useValue: { activasPorCliente: vi.fn().mockReturnValue(of([])) } },
      { provide: MetodoPagoService, useValue: { listar: vi.fn().mockReturnValue(of([{ id: 1, nombre: 'Efectivo', tipo: 'efectivo' }, { id: 2, nombre: 'Tarjeta', tipo: 'tarjeta' }])) } },
      { provide: CuponValidacionService, useValue: { validar: vi.fn() } },
      { provide: ToastService, useValue: { success: vi.fn(), error: vi.fn(), warn: vi.fn() } },
      { provide: BUSCADOR_CLIENTE, useValue: { buscar: vi.fn().mockReturnValue(of([])), obtener: vi.fn((id: string) => of({ id, nombre: 'Cliente' })) } },
      { provide: BUSCADOR_PRODUCTO, useValue: { buscar: vi.fn().mockReturnValue(of([])), obtener: vi.fn() } },
      { provide: BUSCADOR_VARIANTE_DE_PRODUCTO, useValue: { hijosDe: vi.fn().mockReturnValue(of([])) } },
    ] }).compileComponents();
    const sesionActual = TestBed.inject(SesionActualService);
    if (sesion) sesionActual.establecer(sesion);
    const fixture = TestBed.createComponent(VentaComponent);
    fixture.detectChanges();
    const venta = fixture.componentInstance;
    venta['clienteId'].set('01J00000000000000000000104');
    venta.onLineaAgregada({ variante_id: 5, cantidad: 1, etiqueta: 'Pieza' });
    venta['abrirCobro']();
    fixture.detectChanges();
    await fixture.whenStable();
    const lineas = venta['lineasPagoRef'];
    async function valor(etiqueta: string) {
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
      const fila = [...document.querySelectorAll('[role="dialog"] .venta__cobro-resumen dt')]
        .find((dt) => dt.textContent?.trim() === etiqueta);
      return fila?.nextElementSibling?.textContent?.trim();
    }
    async function refrescar() {
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
    }
    const dialogo = () => document.querySelector('[role="dialog"]');
    const botonConsultar = () => [...(dialogo()?.querySelectorAll('button') ?? [])]
      .find((b) => b.textContent?.trim() === 'Consultar');
    async function capturarCodigo(codigo = 'GC-PRUEBA') {
      const campo = dialogo()?.querySelector<HTMLInputElement>('input[placeholder="Código de la gift card"]');
      expect(campo).toBeTruthy();
      if (campo) {
        campo.value = codigo;
        campo.dispatchEvent(new Event('input', { bubbles: true }));
      }
      await refrescar();
    }
    async function consultar() {
      await capturarCodigo();
      const boton = botonConsultar();
      expect(boton).toBeTruthy();
      boton?.click();
      await refrescar();
    }
    async function elegirNota(saldo: string) {
      const nota = { id: '01J00000000000000000000103', saldo_disponible: saldo } as NotaCredito;
      venta['notasCreditoDisponibles'].set([nota]);
      venta['notaCreditoSeleccionadaId'].set(nota.id);
      await refrescar();
    }
    return { venta, sesionActual, botonConsultar, lineas, valor, refrescar, dialogo, capturarCodigo, consultar, consultarSaldo, registrar, elegirNota, el: fixture.nativeElement as HTMLElement };
  }

  afterEach(() => document.querySelectorAll('.cdk-overlay-container').forEach((el) => (el.innerHTML = '')));

  it('muestra el IVA incluido en carrito y cobro sin sumarlo al total', async () => {
    const vista = await abrirCobro({ impuesto: '13.79' });

    expect(vista.el.querySelector('.venta__totales')?.textContent).toMatch(/IVA incluido\s*\$13.79/);
    expect(await vista.valor('IVA incluido')).toBe('$13.79');
    expect(await vista.valor('Total')).toBe('$100.00');
  });

  it('oculta la fila de IVA cuando la cotización devuelve cero', async () => {
    const vista = await abrirCobro();

    expect(vista.el.querySelector('.venta__totales')?.textContent).not.toContain('IVA incluido');
    expect(await vista.valor('IVA incluido')).toBeUndefined();
  });

  it('consulta una vez al pulsar el botón y aplica el mínimo del saldo y el total', async () => {
    const vista = await abrirCobro();
    await vista.capturarCodigo();
    expect(vista.consultarSaldo).not.toHaveBeenCalled();

    await vista.consultar();

    expect(vista.consultarSaldo).toHaveBeenCalledExactlyOnceWith('GC-PRUEBA');
    expect(vista.dialogo()?.textContent).toContain('$150.00');
    expect(vista.venta['montoObjetivoPago']()).toBe(0);
  });

  it.each([
    [404, 'gift_card_saldo_no_disponible', 'Verifica el código de la gift card.'],
    [429, 'demasiadas_solicitudes', 'Intenta de nuevo en un minuto.'],
  ])('muestra el error %s y no aplica la gift card', async (status, error_code, message) => {
    const vista = await abrirCobro();
    vista.consultarSaldo.mockReturnValue(throwError(() => new HttpErrorResponse({ status, error: { error_code, message } })));

    await vista.consultar();

    expect(vista.dialogo()?.textContent).toContain(status === 404 ? 'Gift card no disponible' : message);
    expect(vista.venta['montoObjetivoPago']()).toBe(100);
    vista.lineas.actualizarMetodoPago(0, 1);
    await vista.capturarCodigo('');
    vista.venta.registrarVenta();
    expect(vista.registrar).toHaveBeenCalledWith(expect.objectContaining({ gift_card_codigo: null }), expect.anything(), undefined);
  });

  it('ofrece Consultar al cambiar a una sesión con permiso usando el mismo proveedor de ruta', async () => {
    const vista = await abrirCobro({ proveedorDeRuta: true, sesion: sesionGiftCard(false) });
    expect(vista.botonConsultar()).toBeUndefined();

    vista.sesionActual.limpiar();
    vista.sesionActual.establecer(sesionGiftCard(true));
    await vista.refrescar();

    expect(vista.botonConsultar()).toBeDefined();
  });

  it('no ofrece Consultar mientras no hay una sesión cargada', async () => {
    const vista = await abrirCobro({ sesion: null });

    expect(vista.botonConsultar()).toBeUndefined();
  });

  it('bloquea el registro con un código escrito sin consultar', async () => {
    const vista = await abrirCobro();
    vista.lineas.actualizarMetodoPago(0, 1);
    await vista.capturarCodigo();

    expect(vista.venta['puedeRegistrar']()).toBe(false);
    expect(vista.dialogo()?.textContent).toContain('Consulta el saldo de la gift card o borra el código.');
    vista.venta.registrarVenta();
    expect(vista.registrar).not.toHaveBeenCalled();
  });

  it('bloquea el registro mientras la consulta está en curso', async () => {
    const vista = await abrirCobro();
    vista.lineas.actualizarMetodoPago(0, 1);
    const respuesta = new Subject<{ saldo: string; utilizable: boolean }>();
    vista.consultarSaldo.mockReturnValue(respuesta);

    await vista.consultar();

    expect(vista.venta['puedeRegistrar']()).toBe(false);
    expect(vista.dialogo()?.textContent).toContain('Consulta el saldo de la gift card o borra el código.');
    respuesta.complete();
  });

  it('bloquea el registro con un código que dio 404 hasta borrarlo', async () => {
    const vista = await abrirCobro();
    vista.lineas.actualizarMetodoPago(0, 1);
    vista.consultarSaldo.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 404 })));

    await vista.consultar();

    expect(vista.venta['puedeRegistrar']()).toBe(false);
    expect(vista.dialogo()?.textContent).toContain('Consulta el saldo de la gift card o borra el código.');
    vista.venta.registrarVenta();
    expect(vista.registrar).not.toHaveBeenCalled();

    await vista.capturarCodigo('');
    expect(vista.venta['puedeRegistrar']()).toBe(true);
    vista.venta.registrarVenta();
    expect(vista.registrar).toHaveBeenCalledWith(expect.objectContaining({ gift_card_codigo: null }), expect.anything(), undefined);
  });

  it('permite registrar la venta con el código después de verificar el saldo', async () => {
    const vista = await abrirCobro();
    vista.lineas.actualizarMetodoPago(0, 1);

    await vista.consultar();

    expect(vista.venta['puedeRegistrar']()).toBe(true);
    vista.venta.registrarVenta();
    expect(vista.registrar).toHaveBeenCalledWith(expect.objectContaining({ gift_card_codigo: 'GC-PRUEBA' }), expect.anything(), undefined);
  });

  it('sin el token permite capturar el importe estimado como antes', async () => {
    const vista = await abrirCobro({ conConsulta: false });
    await vista.capturarCodigo();

    expect(vista.dialogo()?.textContent).toContain('Monto que esperas cubrir');
    expect(vista.dialogo()?.textContent).not.toContain('Consultar');
    vista.venta['giftCardMontoEstimado'].set(25);
    expect(vista.venta['montoObjetivoPago']()).toBe(75);
  });

  it('repropone el efectivo al aplicar una gift card con el modal abierto', async () => {
    const vista = await abrirCobro();
    vista.lineas.actualizarMetodoPago(0, 1);
    vista.consultarSaldo.mockReturnValue(of({ saldo: '40.00', utilizable: true }));

    await vista.consultar();

    expect(vista.venta['pagosActuales']().map(({ monto }) => monto)).toEqual([60]);
  });

  it('conserva el efectivo escrito y reajusta solo el propuesto al elegir nota', async () => {
    const vista = await abrirCobro();
    vista.lineas.actualizarMetodoPago(0, 1);
    vista.lineas.actualizarMontoPago(0, 30);
    vista.lineas.agregarLineaPago();
    vista.lineas.actualizarMetodoPago(1, 1);

    await vista.elegirNota('40.00');

    expect(vista.venta['pagosActuales']().map(({ monto }) => monto)).toEqual([30, 30]);
  });

  // pro-01-autorizado: A2 aplica la gift card primero y la nota solo al faltante.
  it('combina gift card y nota para cubrir toda la venta sin pagos ordinarios', async () => {
    const vista = await abrirCobro();
    vista.consultarSaldo.mockReturnValue(of({ saldo: '70.00', utilizable: true }));
    await vista.elegirNota('40.00');
    await vista.consultar();

    expect(vista.dialogo()?.textContent).toContain('Aplica $30.00 de esta nota; saldo restante: $10.00.');
    expect(vista.venta['montoGiftCard']()).toBe(70);
    expect(vista.venta['puedeRegistrar']()).toBe(true);
    vista.venta.registrarVenta();
    expect(vista.registrar).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      pagos: [],
      gift_card_codigo: 'GC-PRUEBA',
      nota_credito_id: '01J00000000000000000000103',
    }), expect.any(String), undefined);
  });
  it('muestra crédito disponible al cliente y cobra solo el anticipo elegido', async () => {
    TestBed.configureTestingModule({ providers: [
      { provide: ClienteService, useValue: { obtener: () => of({
        cliente: { id: '01J00000000000000000000104', limite_credito: '120.00', dias_credito: 7, es_sistema: false },
      }) } },
      { provide: CuentaCobrarService, useValue: { creditoCliente: () => of({
        credito_disponible: '120.00', tiene_cuentas_vencidas: false,
      }) } },
    ] });
    const vista = await abrirCobro();
    vista.sesionActual.establecer({
      ...sesionGiftCard(true),
      modulos_activos: ['cxc', 'gift_cards'],
      permisos: ['gift_cards.consultar_saldo', 'ventas.credito', 'clientes.ver'],
    });
    await vista.refrescar();
    const credito = [...(vista.dialogo()?.querySelectorAll('button') ?? [])].find((boton) => boton.textContent?.trim() === 'A crédito');
    expect(credito).toBeDefined();
    credito?.click();
    await vista.refrescar();
    expect(vista.dialogo()?.textContent).toContain('Crédito disponible: $120.00');
    expect(vista.dialogo()?.textContent).toContain('Vence en 7 días');

    const anticipo = vista.dialogo()?.querySelector<HTMLInputElement>('input[placeholder="Anticipo"]');
    expect(anticipo).toBeTruthy();
    anticipo!.value = '30';
    anticipo!.dispatchEvent(new Event('input', { bubbles: true }));
    vista.lineas.actualizarMetodoPago(0, 1);
    await vista.refrescar();
    expect(vista.venta['montoObjetivoPago']()).toBe(30);
    vista.venta.registrarVenta();
    expect(vista.registrar).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      pagos: [expect.objectContaining({ metodo_pago_id: 1, monto: 30 })],
      monto_credito: 70,
    }), expect.any(String), undefined);
  });
});
