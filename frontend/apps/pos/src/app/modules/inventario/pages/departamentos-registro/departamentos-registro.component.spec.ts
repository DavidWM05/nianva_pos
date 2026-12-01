import { proveedoresDePantalla } from '../../../../testing/proveedores-pantalla';
import { ComponentFixture, TestBed, DeferBlockBehavior, DeferBlockState } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { Router, provideRouter, ActivatedRoute, convertToParamMap } from '@angular/router';
import { ToastService, AuditLogSource } from '@nianva/ui-shared';
import { of, throwError } from 'rxjs';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { DepartamentoService, Departamento } from '@nianva/domain-inventario';
import { DepartamentosRegistroComponent } from './departamentos-registro.component';

describe('DepartamentosRegistroComponent: alta', () => {
  let fixture: ComponentFixture<DepartamentosRegistroComponent>;
  let departamentoService: { crear: ReturnType<typeof vi.fn> };
  let toastService: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };
  let router: Router;

  async function crearComponente(): Promise<void> {
    departamentoService = { crear: vi.fn().mockReturnValue(of({ id: 5, nombre: 'Damas' })) };
    toastService = { success: vi.fn(), error: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [DepartamentosRegistroComponent],
      providers: [
        provideAnimationsAsync(),
        ...proveedoresDePantalla(),
        provideRouter([]),
        { provide: DepartamentoService, useValue: departamentoService },
        { provide: ToastService, useValue: toastService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(DepartamentosRegistroComponent);
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture.detectChanges();
  }

  it('al guardar, crea el departamento y navega a su detalle', async () => {
    await crearComponente();

    fixture.componentInstance.onGuardar({ nombre: 'Damas' });

    expect(departamentoService.crear).toHaveBeenCalledWith({ nombre: 'Damas' });
    expect(toastService.success).toHaveBeenCalledWith('Departamento creado.');
    expect(router.navigate).toHaveBeenCalledWith(['/inventario/departamentos', 5]);
  });

  it('un error generico se reporta por toast, sin navegar', async () => {
    await crearComponente();
    departamentoService.crear.mockReturnValue(throwError(() => ({ status: 500 })));

    fixture.componentInstance.onGuardar({ nombre: 'Damas' });

    expect(toastService.error).toHaveBeenCalledWith('No se pudo crear el departamento.');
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


describe('DepartamentosRegistroComponent: lectura', () => {
  let fixture: ComponentFixture<DepartamentosRegistroComponent>;

  const departamento: Departamento = { id: 5, nombre: 'Damas', descripcion: null, activo: true };

  function providers(permisos: { editar: boolean; eliminar: boolean }) {
    return [
      ...proveedoresDePantalla(),
      { provide: DepartamentoService, useValue: { obtener: vi.fn().mockReturnValue(of({ departamento, permisos })) } },
      { provide: AuditLogSource, useValue: { listar: vi.fn().mockReturnValue(of([])) } },
      { provide: ToastService, useValue: { success: vi.fn(), error: vi.fn() } },
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: '5' }), queryParamMap: convertToParamMap(permisos.editar ? {} : { editar: '1' }) } } },
    ];
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DepartamentosRegistroComponent],
      deferBlockBehavior: DeferBlockBehavior.Manual,
      providers: providers({ editar: true, eliminar: true }),
    }).compileComponents();

    fixture = TestBed.createComponent(DepartamentosRegistroComponent);
    fixture.detectChanges();
  });

  it('renderiza las 2 pestañas y el nombre del departamento', () => {
    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(texto).toContain('Damas');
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

  it('sin permiso de editar, muestra el mismo formulario deshabilitado (visualizar), no lo oculta', async () => {
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [DepartamentosRegistroComponent],
      deferBlockBehavior: DeferBlockBehavior.Manual,
      providers: providers({ editar: false, eliminar: false }),
    }).compileComponents();

    const otroFixture = TestBed.createComponent(DepartamentosRegistroComponent);
    otroFixture.detectChanges();

    const texto = (otroFixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('No tienes permiso para editar departamentos');

    const el: HTMLElement = otroFixture.nativeElement;
    expect(el.querySelector('h1')?.textContent?.trim()).toBe(departamento.nombre);
    expect(el.querySelector('dl[uiDatos]')).not.toBeNull();
    expect([...el.querySelectorAll('button')].some((boton) => boton.textContent?.trim() === 'Editar')).toBe(false);
    expect(el.querySelector('input:enabled, select:enabled, textarea:enabled')).toBeNull();
    Reflect.get(otroFixture.componentInstance, 'editar').call(otroFixture.componentInstance);
    otroFixture.detectChanges();
    expect(el.querySelector('input:enabled, select:enabled, textarea:enabled')).toBeNull();
  });
});
