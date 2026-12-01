import { proveedoresDePantalla } from '../../../../testing/proveedores-pantalla';
import { ComponentFixture, TestBed, DeferBlockBehavior, DeferBlockState } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { Router, provideRouter, ActivatedRoute, convertToParamMap } from '@angular/router';
import { ToastService, AuditLogSource } from '@nianva/ui-shared';
import { of, throwError } from 'rxjs';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { BUSCADOR_CATEGORIA, BUSCADOR_PRODUCTO, BUSCADOR_VARIANTE_DE_PRODUCTO } from '../../../../core/buscadores-entidad.tokens';
import { ReglaPrecioService, ReglaPrecio } from '@nianva/domain-precios';
import { ReglasPrecioRegistroComponent } from './reglas-precio-registro.component';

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


describe('ReglasPrecioRegistroComponent · lectura', () => {
  let fixture: ComponentFixture<ReglasPrecioRegistroComponent>;

  const regla: ReglaPrecio = {
    id: 9,
    nombre: 'Descuento verano',
    tipo: 'porcentaje',
    porcentaje: '10', monto: null,
    cantidad_compra: null,
    cantidad_paga: null,
    precio_bundle: null,
    aplica_a: 'todo',
    categoria: null,
    producto: null,
    variante: null,
    fecha_inicio: null,
    fecha_fin: null,
    activo: true,
  };

  function providers(permisos: { editar: boolean; eliminar: boolean }, reglaService?: unknown) {
    return [
      {
        provide: ReglaPrecioService,
        useValue: reglaService ?? { obtener: vi.fn().mockReturnValue(of({ regla, permisos })) },
      },
      { provide: AuditLogSource, useValue: { listar: vi.fn().mockReturnValue(of([])) } },
      { provide: ToastService, useValue: { success: vi.fn(), error: vi.fn() } },
      { provide: BUSCADOR_CATEGORIA, useValue: { buscar: vi.fn().mockReturnValue(of([])), obtener: vi.fn() } },
      { provide: BUSCADOR_PRODUCTO, useValue: { buscar: vi.fn().mockReturnValue(of([])), obtener: vi.fn() } },
      { provide: BUSCADOR_VARIANTE_DE_PRODUCTO, useValue: { hijosDe: vi.fn().mockReturnValue(of([])) } },
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: '9' }) } } },
    ];
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ReglasPrecioRegistroComponent],
      deferBlockBehavior: DeferBlockBehavior.Manual,
      providers: [...proveedoresDePantalla(), ...providers({ editar: true, eliminar: true })],
    }).compileComponents();

    fixture = TestBed.createComponent(ReglasPrecioRegistroComponent);
    fixture.detectChanges();
  });

  // Corrección UI-20 (H7e): Datos generales va en el cuerpo y solo queda Auditoría.
  it('renderiza las 2 pestañas y el nombre de la regla', () => {
    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(texto).toContain('Descuento verano');
    const registro = fixture.nativeElement as HTMLElement;
    expect(Array.from(registro.querySelectorAll('[role="tab"]'), (tab) => tab.textContent?.trim())).toEqual(['Auditoría']);
    expect(registro.querySelector('h1')?.textContent?.trim()).toBe('Descuento verano');
    expect(registro.querySelectorAll('h1')).toHaveLength(1);
    expect(registro.querySelector('ui-section[cuerpo] dl')?.closest('[role="tabpanel"]')).toBeNull();
    expect(texto).toContain('Auditoría');
  });

  it('el tab de Auditoría no renderiza nucleo-audit-log-viewer hasta que el bloque @defer se activa', async () => {
    const bloques = await fixture.getDeferBlocks();
    expect(bloques).toHaveLength(1);

    expect(fixture.nativeElement.querySelector('nucleo-audit-log-viewer')).toBeNull();

    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('[role="tab"]')?.click();
    fixture.detectChanges();

    await bloques[0].render(DeferBlockState.Complete);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('nucleo-audit-log-viewer')).not.toBeNull();
  });

  // Corrección UI-20 (H7e): los datos permanecen visibles en lectura sin formulario editable.
  it('sin permiso de editar, muestra el mismo formulario deshabilitado (visualizar), no lo oculta', async () => {
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [ReglasPrecioRegistroComponent],
      deferBlockBehavior: DeferBlockBehavior.Manual,
      providers: [...proveedoresDePantalla(), ...providers({ editar: false, eliminar: false })],
    }).compileComponents();

    const otroFixture = TestBed.createComponent(ReglasPrecioRegistroComponent);
    otroFixture.detectChanges();

    const texto = (otroFixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('No tienes permiso para editar reglas de precio');

    const registro = otroFixture.nativeElement as HTMLElement;
    expect(registro.querySelector('ui-section[cuerpo] dl')).not.toBeNull();
    expect(registro.querySelector('ui-form-actions')?.textContent ?? '').not.toContain('Editar');
    expect(registro.querySelector('ui-section[cuerpo] :is(input, select, textarea):enabled')).toBeNull();
    otroFixture.componentInstance['editar']();
    expect(otroFixture.componentInstance['modo']()).toBe('lectura');
  });
});

describe('ReglasPrecioRegistroComponent · alta', () => {
  let fixture: ComponentFixture<ReglasPrecioRegistroComponent>;
  let reglaPrecioService: { crear: ReturnType<typeof vi.fn> };
  let toastService: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };
  let router: Router;

  async function crearComponente(): Promise<void> {
    reglaPrecioService = { crear: vi.fn().mockReturnValue(of({ id: 9, nombre: 'Descuento verano' })) };
    toastService = { success: vi.fn(), error: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [ReglasPrecioRegistroComponent],
      providers: [
        ...proveedoresDePantalla(),
        provideAnimationsAsync(),
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({}) } } },
        { provide: ReglaPrecioService, useValue: reglaPrecioService },
        { provide: ToastService, useValue: toastService },
        { provide: BUSCADOR_CATEGORIA, useValue: { buscar: vi.fn().mockReturnValue(of([])) } },
        { provide: BUSCADOR_PRODUCTO, useValue: { buscar: vi.fn().mockReturnValue(of([])), obtener: vi.fn() } },
        { provide: BUSCADOR_VARIANTE_DE_PRODUCTO, useValue: { hijosDe: vi.fn().mockReturnValue(of([])) } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ReglasPrecioRegistroComponent);
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture.detectChanges();
  }

  it('al guardar, crea la regla y navega a su detalle', async () => {
    await crearComponente();

    fixture.componentInstance.onGuardar({ nombre: 'Descuento verano', tipo: 'porcentaje', aplica_a: 'todo' });

    expect(reglaPrecioService.crear).toHaveBeenCalledWith({ nombre: 'Descuento verano', tipo: 'porcentaje', aplica_a: 'todo' });
    expect(toastService.success).toHaveBeenCalledWith('Regla de precio creada.');
    expect(router.navigate).toHaveBeenCalledWith(['/precios/reglas', 9]);
  });

  it('un error generico se reporta por toast, sin navegar', async () => {
    await crearComponente();
    reglaPrecioService.crear.mockReturnValue(throwError(() => ({ status: 500 })));

    fixture.componentInstance.onGuardar({ nombre: 'Descuento verano', tipo: 'porcentaje', aplica_a: 'todo' });

    expect(toastService.error).toHaveBeenCalledWith('No se pudo crear la regla de precio.');
    expect(router.navigate).not.toHaveBeenCalled();
  });
});

describe('ReglasPrecioRegistroComponent · modos del registro', () => {
  async function crear(id: string | null) {
    const buscador = { buscar: () => of([]), obtener: vi.fn(), hijosDe: () => of([]) };
    await TestBed.configureTestingModule({
      imports: [ReglasPrecioRegistroComponent],
      providers: [
        ...proveedoresDePantalla(),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap(id === null ? {} : { id }) } } },
        { provide: ReglaPrecioService, useValue: { obtener: () => of({ regla: { id: 1, codigo: 'CUPON', nombre: 'Registro', tipo: 'porcentaje' }, permisos: { editar: true } }) } },
        { provide: BUSCADOR_CATEGORIA, useValue: buscador },
        { provide: BUSCADOR_PRODUCTO, useValue: buscador },
        { provide: BUSCADOR_VARIANTE_DE_PRODUCTO, useValue: buscador },
      ],
    }).compileComponents();
    
    const fixture = TestBed.createComponent(ReglasPrecioRegistroComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('sin :id arranca en edición; con :id arranca en lectura', async () => {
    const nuevo = await crear(null);
    expect(nuevo.componentInstance['modo']()).toBe('edicion');

    TestBed.resetTestingModule();
    const guardado = await crear('1');
    expect(guardado.componentInstance['modo']()).toBe('lectura');
  });

  it('Editar cambia a edición y Cancelar vuelve a lectura sin recargar', async () => {
    const fixture = await crear('1');
    fixture.componentInstance['editar']();
    expect(fixture.componentInstance['modo']()).toBe('edicion');

    fixture.componentInstance['cancelar']();
    expect(fixture.componentInstance['modo']()).toBe('lectura');
  });
});
