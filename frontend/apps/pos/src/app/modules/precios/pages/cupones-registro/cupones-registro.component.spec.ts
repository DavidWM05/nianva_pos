import { proveedoresDePantalla } from '../../../../testing/proveedores-pantalla';
import { ComponentFixture, TestBed, DeferBlockBehavior, DeferBlockState } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { Router, provideRouter, ActivatedRoute, convertToParamMap } from '@angular/router';
import { ToastService, AuditLogSource } from '@nianva/ui-shared';
import { of, throwError } from 'rxjs';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { CuponService, Cupon } from '@nianva/domain-precios';
import { CuponesRegistroComponent } from './cupones-registro.component';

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


describe('CuponesRegistroComponent · lectura', () => {
  let fixture: ComponentFixture<CuponesRegistroComponent>;

  const cupon: Cupon = {
    id: 4,
    codigo: 'VERANO10',
    nombre: 'Verano',
    tipo: 'porcentaje',
    porcentaje: '10', monto: null,
    uso_maximo: null,
    uso_maximo_por_cliente: null,
    fecha_inicio: null,
    fecha_fin: null,
    activo: true,
  };

  function providers(permisos: { editar: boolean; eliminar: boolean }) {
    return [
      { provide: CuponService, useValue: { obtener: vi.fn().mockReturnValue(of({ cupon, permisos })) } },
      { provide: AuditLogSource, useValue: { listar: vi.fn().mockReturnValue(of([])) } },
      { provide: ToastService, useValue: { success: vi.fn(), error: vi.fn() } },
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: '4' }) } } },
    ];
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CuponesRegistroComponent],
      deferBlockBehavior: DeferBlockBehavior.Manual,
      providers: [...proveedoresDePantalla(), ...providers({ editar: true, eliminar: true })],
    }).compileComponents();

    fixture = TestBed.createComponent(CuponesRegistroComponent);
    fixture.detectChanges();
  });

  // Corrección UI-20 (H7e): Datos generales va en el cuerpo y solo queda Auditoría.
  it('renderiza las 2 pestañas y el codigo del cupon', () => {
    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(texto).toContain('VERANO10');
    const registro = fixture.nativeElement as HTMLElement;
    expect(Array.from(registro.querySelectorAll('[role="tab"]'), (tab) => tab.textContent?.trim())).toEqual(['Auditoría']);
    expect(registro.querySelector('h1')?.textContent?.trim()).toBe('VERANO10');
    expect(registro.querySelectorAll('h1')).toHaveLength(1);
    expect(registro.querySelector('ui-section[cuerpo] dl')?.closest('[role="tabpanel"]')).toBeNull();
    expect(registro.querySelector('ui-section[cuerpo] dl dt')?.textContent?.trim()).toBe('Nombre');
    expect(registro.querySelector('ui-section[cuerpo] dl dd')?.textContent?.trim()).toBe('Verano');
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
      imports: [CuponesRegistroComponent],
      deferBlockBehavior: DeferBlockBehavior.Manual,
      providers: [...proveedoresDePantalla(), ...providers({ editar: false, eliminar: false })],
    }).compileComponents();

    const otroFixture = TestBed.createComponent(CuponesRegistroComponent);
    otroFixture.detectChanges();

    const texto = (otroFixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('No tienes permiso para editar cupones');

    const registro = otroFixture.nativeElement as HTMLElement;
    expect(registro.querySelector('ui-section[cuerpo] dl')).not.toBeNull();
    expect(registro.querySelector('ui-form-actions')?.textContent ?? '').not.toContain('Editar');
    expect(registro.querySelector('ui-section[cuerpo] :is(input, select, textarea):enabled')).toBeNull();
    otroFixture.componentInstance['editar']();
    expect(otroFixture.componentInstance['modo']()).toBe('lectura');
  });
});

describe('CuponesRegistroComponent · alta', () => {
  let fixture: ComponentFixture<CuponesRegistroComponent>;
  let cuponService: { crear: ReturnType<typeof vi.fn> };
  let toastService: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };
  let router: Router;

  async function crearComponente(): Promise<void> {
    cuponService = { crear: vi.fn().mockReturnValue(of({ id: 4, codigo: 'VERANO10' })) };
    toastService = { success: vi.fn(), error: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [CuponesRegistroComponent],
      providers: [
        ...proveedoresDePantalla(),
        provideAnimationsAsync(),
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({}) } } },
        { provide: CuponService, useValue: cuponService },
        { provide: ToastService, useValue: toastService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CuponesRegistroComponent);
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture.detectChanges();
  }

  it('al guardar, crea el cupon y navega a su detalle', async () => {
    await crearComponente();

    fixture.componentInstance.onGuardar({ codigo: 'VERANO10', nombre: 'Verano', tipo: 'porcentaje', porcentaje: 10 });

    expect(cuponService.crear).toHaveBeenCalledWith({ codigo: 'VERANO10', nombre: 'Verano', tipo: 'porcentaje', porcentaje: 10 });
    expect(toastService.success).toHaveBeenCalledWith('Cupón creado.');
    expect(router.navigate).toHaveBeenCalledWith(['/precios/cupones', 4]);
  });

  it('un error generico se reporta por toast, sin navegar', async () => {
    await crearComponente();
    cuponService.crear.mockReturnValue(throwError(() => ({ status: 500 })));

    fixture.componentInstance.onGuardar({ codigo: 'VERANO10', nombre: 'Verano', tipo: 'porcentaje', porcentaje: 10 });

    expect(toastService.error).toHaveBeenCalledWith('No se pudo crear el cupón.');
    expect(router.navigate).not.toHaveBeenCalled();
  });
});

describe('CuponesRegistroComponent · modos del registro', () => {
  async function crear(id: string | null) {
    const buscador = { buscar: () => of([]), obtener: vi.fn(), hijosDe: () => of([]) };
    await TestBed.configureTestingModule({
      imports: [CuponesRegistroComponent],
      providers: [
        ...proveedoresDePantalla(),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap(id === null ? {} : { id }) } } },
        { provide: CuponService, useValue: { obtener: () => of({ cupon: { id: 1, codigo: 'CUPON', nombre: 'Registro', tipo: 'porcentaje' }, permisos: { editar: true } }) } },

      ],
    }).compileComponents();
    void buscador;
    const fixture = TestBed.createComponent(CuponesRegistroComponent);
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
