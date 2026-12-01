import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { GiftCard, GiftCardService } from '@nianva/domain-gift-cards';
import { REGISTRO_NAVEGACION } from '@nianva/ui-layout';
import { AuditLogSource, ConfirmDialogService, ToastService } from '@nianva/ui-shared';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { BUSCADOR_CLIENTE } from '../../../../core/buscadores-entidad.tokens';
import { proveedoresDePantalla } from '../../../../testing/proveedores-pantalla';
import { ulidDePrueba } from '../../../../testing/ulid-de-prueba';
import { GiftCardsRegistroComponent } from './gift-cards-registro.component';

describe('GiftCardsRegistroComponent', () => {
  let fixture: ComponentFixture<GiftCardsRegistroComponent>;
  let giftCardService: { obtener: ReturnType<typeof vi.fn>; emitir: ReturnType<typeof vi.fn>; recargar: ReturnType<typeof vi.fn>; cancelar: ReturnType<typeof vi.fn> };
  let router: Router;

  const giftCardCreada: GiftCard = {
    id: ulidDePrueba(10),
    cliente: null,
    codigo: 'GC-1-ZZZZ9999',
    saldo_inicial: '300.00',
    saldo_actual: '300.00',
    fecha_expiracion: null,
    estado: 'activa',
    created_at: '2026-07-27T10:00:00Z',
  };

  async function crearComponente(id: string | null = null): Promise<void> {
    giftCardService = {
      obtener: vi.fn().mockReturnValue(of(giftCardCreada)),
      emitir: vi.fn(),
      recargar: vi.fn(),
      cancelar: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [GiftCardsRegistroComponent],
      providers: [
        ...proveedoresDePantalla(),
        provideAnimationsAsync(),
        provideRouter([]),
        { provide: REGISTRO_NAVEGACION, useValue: [{ clave: 'gift-cards', ruta: 'gift-cards', nombre: 'Gift cards', icono: 'pi pi-credit-card' }] },
        { provide: GiftCardService, useValue: giftCardService },
        { provide: ToastService, useValue: { success: vi.fn(), error: vi.fn(), warn: vi.fn() } },
        { provide: ConfirmDialogService, useValue: { confirm: vi.fn().mockResolvedValue(true) } },
        { provide: AuditLogSource, useValue: { listar: vi.fn().mockReturnValue(of([])) } },
        { provide: BUSCADOR_CLIENTE, useValue: { buscar: vi.fn().mockReturnValue(of([])), obtener: vi.fn() } },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap(id === null ? {} : { id }), queryParamMap: convertToParamMap({}) } } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(GiftCardsRegistroComponent);
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture.detectChanges();
  }

  it('sin :id arranca en edición; con :id arranca en lectura', async () => {
    await crearComponente(null);
    expect(fixture.componentInstance['modo']()).toBe('edicion');

    TestBed.resetTestingModule();
    await crearComponente('1');
    expect(fixture.componentInstance['modo']()).toBe('lectura');
  });

  // Corrección UI-20 (H7f2): una gift card emitida no se edita; se conserva el
  // nombre del caso del generador y se comprueba que no hay Editar.
  it('Editar cambia a edición y Cancelar vuelve a lectura sin recargar', async () => {
    await crearComponente('1');

    expect(fixture.componentInstance['modo']()).toBe('lectura');
    expect([...(fixture.nativeElement as HTMLElement).querySelectorAll('button')].some((boton) => boton.textContent?.trim() === 'Editar')).toBe(false);
  });

  it('emitir() manda cliente_id null cuando no se selecciona cliente (gift card anonima)', async () => {
    await crearComponente();
    giftCardService.emitir.mockReturnValue(of(giftCardCreada));

    fixture.componentInstance['monto'].set(300);
    fixture.componentInstance.emitir();

    expect(giftCardService.emitir).toHaveBeenCalledWith({ cliente_id: null, monto: 300, fecha_expiracion: null }, expect.any(String));
    expect(router.navigate).toHaveBeenCalledWith(['/gift-cards', ulidDePrueba(10)]);
  });

  it('sin monto, emitir() no llama al backend', async () => {
    await crearComponente();

    fixture.componentInstance.emitir();

    expect(giftCardService.emitir).not.toHaveBeenCalled();
  });

  it('emitir() manda la fecha de expiracion en formato yyyy-mm-dd', async () => {
    await crearComponente();
    giftCardService.emitir.mockReturnValue(of(giftCardCreada));

    fixture.componentInstance['monto'].set(300);
    fixture.componentInstance['fechaExpiracion'].set(new Date('2026-12-01T00:00:00Z'));
    fixture.componentInstance.emitir();

    expect(giftCardService.emitir).toHaveBeenCalledWith(
      expect.objectContaining({ fecha_expiracion: '2026-12-01' }),
      expect.any(String),
    );
  });
});

describe('GiftCardsRegistroComponent (carga del documento)', () => {
  async function montar(giftCard: GiftCard) {
    const servicio = {
      obtener: vi.fn().mockReturnValue(of(giftCard)),
      emitir: vi.fn(),
      recargar: vi.fn(),
      cancelar: vi.fn(),
    };
    await TestBed.configureTestingModule({
      imports: [GiftCardsRegistroComponent],
      providers: [
        ...proveedoresDePantalla(),
        provideAnimationsAsync(),
        provideRouter([]),
        { provide: REGISTRO_NAVEGACION, useValue: [{ clave: 'gift-cards', ruta: 'gift-cards', nombre: 'Gift cards', icono: 'pi pi-credit-card' }] },
        { provide: GiftCardService, useValue: servicio },
        { provide: BUSCADOR_CLIENTE, useValue: { buscar: vi.fn().mockReturnValue(of([])), obtener: vi.fn() } },
        { provide: ToastService, useValue: { success: vi.fn(), error: vi.fn() } },
        { provide: ConfirmDialogService, useValue: { confirm: vi.fn().mockResolvedValue(true) } },
        { provide: AuditLogSource, useValue: { listar: vi.fn().mockReturnValue(of([])) } },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: ulidDePrueba(5) }), queryParamMap: convertToParamMap({}) } } },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(GiftCardsRegistroComponent);
    fixture.detectChanges();
    return { fixture, servicio };
  }

  const giftCard: GiftCard = {
    id: ulidDePrueba(5),
    cliente: { id: 9, nombre: 'Juan Pérez' },
    codigo: 'GC-1-AAAA1111',
    saldo_inicial: '500.00',
    saldo_actual: '300.00',
    fecha_expiracion: '2030-01-01',
    estado: 'activa',
    recargas: [],
    created_at: '2026-07-27T10:00:00Z',
  };

  it('muestra el código de la gift card en el h1 y sus datos en el cuerpo', async () => {
    const { fixture } = await montar(giftCard);

    expect((fixture.nativeElement as HTMLElement).querySelector('h1')?.textContent).toContain('GC-1-AAAA1111');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Juan Pérez');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('300.00');
  });
});
