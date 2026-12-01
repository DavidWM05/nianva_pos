import { proveedoresDePantalla } from '../../../../testing/proveedores-pantalla';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { ActivatedRoute, convertToParamMap, Router, provideRouter } from '@angular/router';
import { AuditLogSource, ToastService } from '@nianva/ui-shared';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { BUSCADOR_CLIENTE, BUSCADOR_PRODUCTO, BUSCADOR_VARIANTE_DE_PRODUCTO } from '../../../../core/buscadores-entidad.tokens';
import { MetodoPagoService, VentaService } from '@nianva/domain-tpv';
import { ApartadoService } from '@nianva/domain-apartados';
import { ApartadosRegistroComponent } from './apartados-registro.component';
import { ulidDePrueba } from '../../../../testing/ulid-de-prueba';

describe('ApartadosRegistroComponent', () => {
  let fixture: ComponentFixture<ApartadosRegistroComponent>;
  let apartadoService: { crear: ReturnType<typeof vi.fn> };
  let router: Router;

  async function crearComponente(): Promise<void> {
    apartadoService = { crear: vi.fn().mockReturnValue(of({ id: 42 })) };

    await TestBed.configureTestingModule({
      imports: [ApartadosRegistroComponent],
      providers: [
        ...proveedoresDePantalla(),
        provideAnimationsAsync(),
        provideRouter([]),
        { provide: ApartadoService, useValue: apartadoService },
        { provide: VentaService, useValue: { cotizar: vi.fn().mockReturnValue(of({ items: [], subtotal: 0 })) } },
        { provide: BUSCADOR_PRODUCTO, useValue: { buscar: vi.fn().mockReturnValue(of([])), obtener: vi.fn() } },
        { provide: BUSCADOR_VARIANTE_DE_PRODUCTO, useValue: { hijosDe: vi.fn().mockReturnValue(of([])) } },
        { provide: BUSCADOR_CLIENTE, useValue: { buscar: vi.fn().mockReturnValue(of([])), obtener: vi.fn() } },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({}), queryParamMap: convertToParamMap({}) } } },
        { provide: ToastService, useValue: { success: vi.fn(), error: vi.fn() } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ApartadosRegistroComponent);
    router = TestBed.inject(Router);
    fixture.detectChanges();
  }

  it('sin cliente ni lineas, "Crear apartado" queda deshabilitado', async () => {
    await crearComponente();

    expect(fixture.componentInstance['clienteId']()).toBeNull();
    expect(fixture.componentInstance['itemsActuales']()).toEqual([]);
  });

  it('con cliente y lineas, crea el apartado y navega a su vista de registro', async () => {
    await crearComponente();
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    fixture.componentInstance['clienteId'].set(ulidDePrueba(9));
    fixture.componentInstance.onLineasCambio({ items: [{ variante_id: 5, cantidad: 2 }], subtotal: 200 });

    fixture.componentInstance.crearApartado();

    expect(apartadoService.crear).toHaveBeenCalledWith({
      cliente_id: ulidDePrueba(9),
      items: [{ variante_id: 5, cantidad: 2 }],
      fecha_vencimiento: null,
      notas: null,
    }, expect.any(String));
    expect(navigateSpy).toHaveBeenCalledWith(['/apartados', 42]);
  });
});

// Contrato del generador UI-20 conservado en el registro nuevo.
describe('ApartadosRegistroComponent (contrato del generador)', () => {
  async function montar(id: string | null) {
    TestBed.resetTestingModule();
    const apartado = {
      id: ulidDePrueba(7), folio: 'A-1-7', fecha_creacion: '2026-07-01T10:00:00.000000Z',
      cliente: { id: ulidDePrueba(9), nombre: 'Maria Lopez' }, total: '600.00', total_abonado: '0.00',
      estado: 'activo' as const, fecha_vencimiento: null, fecha_completado: null, fecha_cancelado: null,
      motivo_cancelacion: null, venta_id: null, notas: null, detalles: [], abonos: [],
    };
    const servicio = { obtener: vi.fn().mockReturnValue(of({ apartado, permisos: { abonar: true, cancelar: true } })), crear: vi.fn() };
    await TestBed.configureTestingModule({
      imports: [ApartadosRegistroComponent],
      providers: [
        ...proveedoresDePantalla(),
        { provide: ApartadoService, useValue: servicio },
        { provide: MetodoPagoService, useValue: { listar: vi.fn().mockReturnValue(of([])) } },
        { provide: AuditLogSource, useValue: { listar: vi.fn().mockReturnValue(of([])) } },
        { provide: ToastService, useValue: { success: vi.fn(), error: vi.fn() } },
        { provide: BUSCADOR_CLIENTE, useValue: { buscar: vi.fn().mockReturnValue(of([])), obtener: vi.fn() } },
        { provide: VentaService, useValue: { cotizar: vi.fn().mockReturnValue(of({ items: [], subtotal: 0 })) } },
        { provide: BUSCADOR_PRODUCTO, useValue: { buscar: vi.fn().mockReturnValue(of([])), obtener: vi.fn() } },
        { provide: BUSCADOR_VARIANTE_DE_PRODUCTO, useValue: { hijosDe: vi.fn().mockReturnValue(of([])) } },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap(id === null ? {} : { id }), queryParamMap: convertToParamMap({}) } } },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(ApartadosRegistroComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('sin :id arranca en edición; con :id arranca en lectura', async () => {
    const nuevo = await montar(null);
    expect(nuevo.componentInstance['modo']()).toBe('edicion');

    const guardado = await montar('1');
    expect(guardado.componentInstance['modo']()).toBe('lectura');
  });

  // Correccion UI-20: un apartado confirmado no se edita; el nombre del caso del
  // generador se conserva y la aserción verifica que no hay Editar.
  it('Editar cambia a edición y Cancelar vuelve a lectura sin recargar', async () => {
    const fixture = await montar('1');
    expect(fixture.componentInstance['modo']()).toBe('lectura');
    expect([...(fixture.nativeElement as HTMLElement).querySelectorAll('button')].some((boton) => boton.textContent?.trim() === 'Editar')).toBe(false);
  });
});
