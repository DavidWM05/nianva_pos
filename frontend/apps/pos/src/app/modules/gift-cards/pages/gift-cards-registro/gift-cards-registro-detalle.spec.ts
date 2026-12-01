import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, DeferBlockBehavior, TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { GiftCard, GiftCardService } from '@nianva/domain-gift-cards';
import { REGISTRO_NAVEGACION } from '@nianva/ui-layout';
import { AuditLogSource, ConfirmDialogService, ToastService } from '@nianva/ui-shared';
import { of, throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { BUSCADOR_CLIENTE } from '../../../../core/buscadores-entidad.tokens';
import { proveedoresDePantalla } from '../../../../testing/proveedores-pantalla';
import { ulidDePrueba } from '../../../../testing/ulid-de-prueba';
import { GiftCardsRegistroComponent } from './gift-cards-registro.component';

// jsdom no implementa ResizeObserver -- lo usa PrimeNG's TabList (detras de
// RecordTabsComponent) en ngAfterViewInit. Mismo stub que
// cotizacion-detalle.component.spec.ts.
/* eslint-disable @typescript-eslint/no-empty-function */
if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  } as unknown as typeof ResizeObserver;
}
/* eslint-enable @typescript-eslint/no-empty-function */

describe('GiftCardsRegistroComponent (detalle)', () => {
  let fixture: ComponentFixture<GiftCardsRegistroComponent>;
  let giftCardService: { obtener: ReturnType<typeof vi.fn>; recargar: ReturnType<typeof vi.fn>; cancelar: ReturnType<typeof vi.fn> };
  let confirmDialog: { confirm: ReturnType<typeof vi.fn> };
  let toast: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };

  function giftCardCon(overrides: Partial<GiftCard>): GiftCard {
    return {
      id: ulidDePrueba(5),
      cliente: { id: 9, nombre: 'Juan Pérez' },
      codigo: 'GC-1-AAAA1111',
      saldo_inicial: '500.00',
      saldo_actual: '300.00',
      fecha_expiracion: '2030-01-01',
      estado: 'activa',
      recargas: [],
      created_at: '2026-07-27T10:00:00Z',
      ...overrides,
    };
  }

  async function crearComponente(giftCard: GiftCard): Promise<void> {
    giftCardService = {
      obtener: vi.fn().mockReturnValue(of(giftCard)),
      recargar: vi.fn(),
      cancelar: vi.fn(),
    };
    confirmDialog = { confirm: vi.fn().mockResolvedValue(true) };
    toast = { success: vi.fn(), error: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [GiftCardsRegistroComponent],
      deferBlockBehavior: DeferBlockBehavior.Manual,
      providers: [
        provideAnimationsAsync(),
        ...proveedoresDePantalla(),
        provideRouter([]),
        { provide: REGISTRO_NAVEGACION, useValue: [{ clave: 'gift-cards', ruta: 'gift-cards', nombre: 'Gift cards', icono: 'pi pi-credit-card' }] },
        { provide: GiftCardService, useValue: giftCardService },
        { provide: BUSCADOR_CLIENTE, useValue: { buscar: vi.fn().mockReturnValue(of([])), obtener: vi.fn() } },
        { provide: AuditLogSource, useValue: { listar: vi.fn().mockReturnValue(of([])) } },
        { provide: ConfirmDialogService, useValue: confirmDialog },
        { provide: ToastService, useValue: toast },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: ulidDePrueba(5) }) } } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(GiftCardsRegistroComponent);
    fixture.detectChanges();
  }

  it('activa y no expirada: puedeRecargar() y puedeCancelar() son verdaderos', async () => {
    await crearComponente(giftCardCon({ estado: 'activa', fecha_expiracion: '2030-01-01' }));

    expect(fixture.componentInstance['puedeRecargar']()).toBe(true);
    expect(fixture.componentInstance['puedeCancelar']()).toBe(true);
  });

  it('cancelada: puedeRecargar() y puedeCancelar() son falsos', async () => {
    await crearComponente(giftCardCon({ estado: 'cancelada' }));

    expect(fixture.componentInstance['puedeRecargar']()).toBe(false);
    expect(fixture.componentInstance['puedeCancelar']()).toBe(false);
  });

  it('fecha_expiracion en el pasado: puedeRecargar() es falso aunque estado siga "activa" en BD', async () => {
    await crearComponente(giftCardCon({ estado: 'activa', fecha_expiracion: '2020-01-01' }));

    expect(fixture.componentInstance['puedeRecargar']()).toBe(false);
  });

  it('confirmarRecargar() llama a recargar() y vuelve a pedir la gift card completa (no usa la respuesta de recargar directamente)', async () => {
    await crearComponente(giftCardCon({ estado: 'activa', fecha_expiracion: '2030-01-01' }));
    // GiftCardController::recargar() devuelve el modelo via ->fresh(), sin
    // `recargas` cargado -- si el componente usara esta respuesta
    // directamente, perderia el historial. Por eso debe recargar() con
    // obtener() en vez de usar esto.
    giftCardService.recargar.mockReturnValue(of(giftCardCon({ saldo_actual: '500.00', recargas: undefined })));

    fixture.componentInstance.abrirRecargar();
    fixture.componentInstance['montoRecarga'].set(200);
    fixture.componentInstance.onPagosRecarga({ pagos: [{ metodo_pago_id: 1, monto: 200 }], cuadra: true, suma: 200 });
    fixture.componentInstance.confirmarRecargar();

    expect(giftCardService.recargar).toHaveBeenCalledWith(ulidDePrueba(5), 200, [{ metodo_pago_id: 1, monto: 200 }], expect.any(String));
    expect(giftCardService.obtener).toHaveBeenCalledTimes(2); // 1 al iniciar + 1 al recargar
    expect(toast.success).toHaveBeenCalledWith('Gift card recargada.');
  });

  it('confirmarRecargar() con error de negocio muestra el mensaje real', async () => {
    await crearComponente(giftCardCon({ estado: 'activa', fecha_expiracion: '2030-01-01' }));
    giftCardService.recargar.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 422, error: { message: 'La gift card está expirada.', error_code: 'gift_card_expirada' } })),
    );

    fixture.componentInstance.abrirRecargar();
    fixture.componentInstance['montoRecarga'].set(200);
    fixture.componentInstance.onPagosRecarga({ pagos: [{ metodo_pago_id: 1, monto: 200 }], cuadra: true, suma: 200 });
    fixture.componentInstance.confirmarRecargar();

    expect(toast.error).toHaveBeenCalledWith('La gift card está expirada.');
  });

  it('cancelar() pide confirmación antes de llamar al backend', async () => {
    await crearComponente(giftCardCon({ estado: 'activa' }));
    confirmDialog.confirm.mockResolvedValue(false);

    await fixture.componentInstance.cancelar();

    expect(giftCardService.cancelar).not.toHaveBeenCalled();
  });

  it('cancelar() confirmado llama al backend y recarga la gift card', async () => {
    await crearComponente(giftCardCon({ estado: 'activa' }));
    giftCardService.cancelar.mockReturnValue(of(undefined));

    await fixture.componentInstance.cancelar();

    expect(giftCardService.cancelar).toHaveBeenCalledWith(ulidDePrueba(5), expect.any(String));
    expect(toast.success).toHaveBeenCalledWith('Gift card cancelada.');
    expect(giftCardService.obtener).toHaveBeenCalledTimes(2); // 1 al iniciar + 1 al recargar
  });

  it('sin recargas, muestra el mensaje de "no se ha recargado todavía"', async () => {
    await crearComponente(giftCardCon({ recargas: [] }));

    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('no se ha recargado todavía');
  });

  it('con recargas, lista cada una con su monto y quién la registró', async () => {
    await crearComponente(
      giftCardCon({
        recargas: [{ id: ulidDePrueba(1), monto: '200.00', usuario: { id: 3, nombre: 'Ana' }, fecha: '2026-07-20T10:00:00Z' }],
      }),
    );

    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('200.00');
    expect(texto).toContain('Ana');
  });
});
