import { ComponentFixture, TestBed, DeferBlockBehavior, DeferBlockState } from '@angular/core/testing';
import { proveedoresDePantalla } from '../../../../testing/proveedores-pantalla';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { Router, provideRouter, ActivatedRoute, convertToParamMap } from '@angular/router';
import { ToastService, AuditLogSource } from '@nianva/ui-shared';
import { of, throwError } from 'rxjs';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { MetodoPagoAdminService, MetodoPagoAdmin } from '@nianva/domain-administracion';
import { MetodosPagoRegistroComponent } from './metodos-pago-registro.component';

describe('MetodosPagoRegistroComponent: alta', () => {
  let fixture: ComponentFixture<MetodosPagoRegistroComponent>;
  let metodoPagoService: { crear: ReturnType<typeof vi.fn> };
  let toastService: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };
  let router: Router;

  async function crearComponente(): Promise<void> {
    metodoPagoService = { crear: vi.fn().mockReturnValue(of({ id: 8, nombre: 'Vales de despensa' })) };
    toastService = { success: vi.fn(), error: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [MetodosPagoRegistroComponent],
      providers: [...proveedoresDePantalla(),
        provideAnimationsAsync(),
        provideRouter([]),
        { provide: MetodoPagoAdminService, useValue: metodoPagoService },
        { provide: ToastService, useValue: toastService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MetodosPagoRegistroComponent);
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture.detectChanges();
  }

  it('al guardar, crea el metodo de pago y navega a su detalle', async () => {
    await crearComponente();

    fixture.componentInstance.onGuardar({ nombre: 'Vales de despensa', tipo: 'otro', incluir_en_financiero: true });

    expect(metodoPagoService.crear).toHaveBeenCalledWith({
      nombre: 'Vales de despensa',
      tipo: 'otro',
      incluir_en_financiero: true,
    });
    expect(toastService.success).toHaveBeenCalledWith('Método de pago creado.');
    expect(router.navigate).toHaveBeenCalledWith(['/metodos-pago', 8]);
  });

  it('un error generico se reporta por toast, sin navegar', async () => {
    await crearComponente();
    metodoPagoService.crear.mockReturnValue(throwError(() => ({ status: 500 })));

    fixture.componentInstance.onGuardar({ nombre: 'Vales de despensa', tipo: 'otro', incluir_en_financiero: true });

    expect(toastService.error).toHaveBeenCalledWith('No se pudo crear el método de pago.');
    expect(router.navigate).not.toHaveBeenCalled();
  });
});

// jsdom no implementa ResizeObserver -- lo usa PrimeNG's TabList detras de
// RecordTabsComponent (ver el mismo stub en cliente-detalle.component.spec.ts).
/* eslint-disable @typescript-eslint/no-empty-function */
if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  } as unknown as typeof ResizeObserver;
}
/* eslint-enable @typescript-eslint/no-empty-function */


describe('MetodosPagoRegistroComponent: lectura', () => {
  let fixture: ComponentFixture<MetodosPagoRegistroComponent>;

  const metodoPago: MetodoPagoAdmin = {
    id: 1,
    nombre: 'Efectivo',
    tipo: 'efectivo',
    incluir_en_financiero: true,
    activo: true,
    es_global: true,
  };

  function providers(metodoPagoDevuelto: MetodoPagoAdmin, permisos: { editar: boolean; eliminar: boolean }, solicitarEdicion = !permisos.editar) {
    return [
      ...proveedoresDePantalla(),
      {
        provide: MetodoPagoAdminService,
        useValue: { obtener: vi.fn().mockReturnValue(of({ metodoPago: metodoPagoDevuelto, permisos })) },
      },
      { provide: AuditLogSource, useValue: { listar: vi.fn().mockReturnValue(of([])) } },
      { provide: ToastService, useValue: { success: vi.fn(), error: vi.fn() } },
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: '1' }), queryParamMap: convertToParamMap(solicitarEdicion ? { editar: '1' } : {}) } } },
    ];
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MetodosPagoRegistroComponent],
      deferBlockBehavior: DeferBlockBehavior.Manual,
      providers: providers(metodoPago, { editar: true, eliminar: true }),
    }).compileComponents();

    fixture = TestBed.createComponent(MetodosPagoRegistroComponent);
    fixture.detectChanges();
  });

  it('renderiza las 2 pestañas y el nombre del metodo de pago', () => {
    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(texto).toContain('Efectivo');
    expect(texto).toContain('Datos generales');
    const pestanas = fixture.nativeElement.querySelectorAll('[role="tab"]');
    expect(pestanas).toHaveLength(1);
    expect(pestanas[0].getAttribute('aria-selected')).toBe('false');
    expect(texto).toContain('Auditoría');
  });

  it('el tab de Auditoría no renderiza nucleo-audit-log-viewer hasta que el bloque @defer se activa', async () => {
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('nucleo-audit-log-viewer')).toBeNull();
    el.querySelector<HTMLElement>('[role="tab"]')?.click();
    fixture.detectChanges();
    expect(el.querySelector('nucleo-audit-log-viewer')).toBeNull();
    const bloques = await fixture.getDeferBlocks();
    expect(bloques).toHaveLength(1);

    await bloques[0].render(DeferBlockState.Complete);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('nucleo-audit-log-viewer')).not.toBeNull();
  });

  it('siendo global, muestra el mismo formulario deshabilitado aunque el usuario tenga permiso de editar', async () => {
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [MetodosPagoRegistroComponent],
      providers: providers(metodoPago, { editar: true, eliminar: true }, true),
    }).compileComponents();
    fixture = TestBed.createComponent(MetodosPagoRegistroComponent);
    fixture.detectChanges();
    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('catálogo global');

    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('h1')?.textContent?.trim()).toBe(metodoPago.nombre);
    expect(el.querySelector('dl[uiDatos]')).not.toBeNull();
    expect([...el.querySelectorAll('button')].some((boton) => boton.textContent?.trim() === 'Editar')).toBe(false);
    expect(el.querySelector('input:enabled, select:enabled, textarea:enabled')).toBeNull();
    Reflect.get(fixture.componentInstance, 'editar').call(fixture.componentInstance);
    fixture.detectChanges();
    expect(el.querySelector('input:enabled, select:enabled, textarea:enabled')).toBeNull();
  });

  it('sin permiso de editar (y no global), muestra el mismo formulario deshabilitado, no lo oculta', async () => {
    const propio: MetodoPagoAdmin = { ...metodoPago, id: 2, nombre: 'Vales', es_global: false };

    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [MetodosPagoRegistroComponent],
      deferBlockBehavior: DeferBlockBehavior.Manual,
      providers: providers(propio, { editar: false, eliminar: false }),
    }).compileComponents();

    const otroFixture = TestBed.createComponent(MetodosPagoRegistroComponent);
    otroFixture.detectChanges();

    const texto = (otroFixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('No tienes permiso para editar métodos de pago');

    const el: HTMLElement = otroFixture.nativeElement;
    expect(el.querySelector('h1')?.textContent?.trim()).toBe(propio.nombre);
    expect(el.querySelector('dl[uiDatos]')).not.toBeNull();
    expect([...el.querySelectorAll('button')].some((boton) => boton.textContent?.trim() === 'Editar')).toBe(false);
    expect(el.querySelector('input:enabled, select:enabled, textarea:enabled')).toBeNull();
    Reflect.get(otroFixture.componentInstance, 'editar').call(otroFixture.componentInstance);
    otroFixture.detectChanges();
    expect(el.querySelector('input:enabled, select:enabled, textarea:enabled')).toBeNull();
  });
});
