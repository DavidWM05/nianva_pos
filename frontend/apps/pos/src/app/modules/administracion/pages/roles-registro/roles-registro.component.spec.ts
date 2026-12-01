import { ComponentFixture, DeferBlockBehavior, DeferBlockState, TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { AuditLogSource, ToastService } from '@nianva/ui-shared';
import { proveedoresDePantalla } from '../../../../testing/proveedores-pantalla';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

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

import { GrupoPermisos, PermisoService, Rol, RolService } from '@nianva/domain-administracion';
import { RolesRegistroComponent } from './roles-registro.component';

describe('RolesRegistroComponent', () => {
  let fixture: ComponentFixture<RolesRegistroComponent>;

  const rol: Rol = { id: 7, nombre: 'Cajero', descripcion: null, es_sistema: false, permisos: [1, 2] };

  const grupos: GrupoPermisos[] = [
    { modulo: 'ventas', permisos: [
      { id: 1, modulo: 'ventas', accion: 'ver', nombre: 'ventas.ver', descripcion: null },
      { id: 3, modulo: 'ventas', accion: 'cancelar', nombre: 'ventas.cancelar', descripcion: null },
    ] },
    { modulo: 'usuarios', permisos: [
      { id: 2, modulo: 'usuarios', accion: 'ver', nombre: 'usuarios.ver', descripcion: null },
    ] },
  ];

  function providers(rolDevuelto: Rol, permisos: { editar: boolean; eliminar: boolean }, id: string | null = '7') {
    return [
      provideAnimationsAsync(),
      ...proveedoresDePantalla(),
      { provide: RolService, useValue: { obtener: vi.fn().mockReturnValue(of({ rol: rolDevuelto, permisos })) } },
      { provide: AuditLogSource, useValue: { listar: vi.fn().mockReturnValue(of([])) } },
      { provide: ToastService, useValue: { success: vi.fn(), error: vi.fn() } },
      { provide: PermisoService, useValue: { agrupadosPorModulo: vi.fn().mockReturnValue(of(grupos)) } },
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap(id === null ? {} : { id }) } } },
    ];
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RolesRegistroComponent],
      deferBlockBehavior: DeferBlockBehavior.Manual,
      providers: providers(rol, { editar: true, eliminar: true }),
    }).compileComponents();

    fixture = TestBed.createComponent(RolesRegistroComponent);
    fixture.detectChanges();
  });

  // Corrección UI-20 (H7d): Datos generales va en el cuerpo; Auditoría es la única pestaña.
  it('renderiza las 2 pestañas y el nombre del rol', () => {
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('h1')?.textContent?.trim()).toBe('Cajero');
    expect(el.textContent?.split('Cajero')).toHaveLength(2);
    const datos = el.querySelector('ui-section[cuerpo]');
    expect(datos?.textContent).toContain('Descripción');
    expect(datos?.closest('[role="tabpanel"]')).toBeNull();
    const tabs = [...el.querySelectorAll('[role="tab"]')];
    expect(tabs.map((tab) => tab.textContent?.trim())).toEqual(['Auditoría']);
    expect(tabs[0].getAttribute('aria-selected')).toBe('false');
  });

  it('el tab de Auditoría no renderiza nucleo-audit-log-viewer hasta que el bloque @defer se activa', async () => {
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('nucleo-audit-log-viewer')).toBeNull();
    el.querySelector<HTMLElement>('[role="tab"]')?.click();
    fixture.detectChanges();
    const bloques = await fixture.getDeferBlocks();
    expect(bloques).toHaveLength(1);

    expect(fixture.nativeElement.querySelector('nucleo-audit-log-viewer')).toBeNull();

    await bloques[0].render(DeferBlockState.Complete);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('nucleo-audit-log-viewer')).not.toBeNull();
  });

  // Corrección UI-20 (H7d): los permisos asignados se muestran como texto, sin casillas.
  it('siendo de sistema, muestra el mismo formulario deshabilitado aunque el usuario tenga permiso de editar', async () => {
    const rolSistema: Rol = { ...rol, id: 1, nombre: 'admin', es_sistema: true };

    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [RolesRegistroComponent],
      deferBlockBehavior: DeferBlockBehavior.Manual,
      providers: providers(rolSistema, { editar: true, eliminar: true }),
    }).compileComponents();

    const otroFixture = TestBed.createComponent(RolesRegistroComponent);
    otroFixture.detectChanges();

    const texto = (otroFixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('rol de sistema');

    const el = otroFixture.nativeElement as HTMLElement;
    expect(el.querySelector('ui-section[cuerpo]')?.textContent).toContain('Descripción');
    const permisos = el.querySelector('ui-section[titulo="Permisos"]');
    expect(permisos?.textContent).toContain('2 de 3 permisos');
    expect(permisos?.querySelector('dl')?.textContent).toContain('Ventas');
    expect(permisos?.querySelector('dd')?.textContent?.trim()).toBe('Ver');
    expect(permisos?.textContent).not.toContain('Cancelar');
    expect(permisos?.querySelectorAll('input[type="checkbox"], [role="checkbox"]')).toHaveLength(0);
    expect([...el.querySelectorAll('button')].some(boton => boton.textContent?.trim() === 'Editar')).toBe(false);
    expect(el.querySelector('input:enabled, textarea:enabled, select:enabled')).toBeNull();
    otroFixture.componentInstance['editar']();
    otroFixture.detectChanges();
    expect(otroFixture.componentInstance['modo']()).toBe('lectura');
    expect(el.querySelector('input:enabled, textarea:enabled, select:enabled')).toBeNull();
  });

  // Corrección UI-20 (H7d): los permisos asignados se muestran como texto, sin casillas.
  it('sin permiso de editar (y no de sistema), muestra el mismo formulario deshabilitado, no lo oculta', async () => {
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [RolesRegistroComponent],
      deferBlockBehavior: DeferBlockBehavior.Manual,
      providers: providers(rol, { editar: false, eliminar: false }),
    }).compileComponents();

    const otroFixture = TestBed.createComponent(RolesRegistroComponent);
    otroFixture.detectChanges();

    const texto = (otroFixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('No tienes permiso para editar roles');

    const el = otroFixture.nativeElement as HTMLElement;
    expect(el.querySelector('ui-section[cuerpo]')?.textContent).toContain('Descripción');
    const permisos = el.querySelector('ui-section[titulo="Permisos"]');
    expect(permisos?.textContent).toContain('2 de 3 permisos');
    expect(permisos?.querySelector('dl')?.textContent).toContain('Ventas');
    expect(permisos?.querySelector('dd')?.textContent?.trim()).toBe('Ver');
    expect(permisos?.textContent).not.toContain('Cancelar');
    expect(permisos?.querySelectorAll('input[type="checkbox"], [role="checkbox"]')).toHaveLength(0);
    expect([...el.querySelectorAll('button')].some(boton => boton.textContent?.trim() === 'Editar')).toBe(false);
    expect(el.querySelector('input:enabled, textarea:enabled, select:enabled')).toBeNull();
    otroFixture.componentInstance['editar']();
    otroFixture.detectChanges();
    expect(otroFixture.componentInstance['modo']()).toBe('lectura');
    expect(el.querySelector('input:enabled, textarea:enabled, select:enabled')).toBeNull();
  });

  it('sin :id arranca en edición; con :id arranca en lectura', async () => {
    expect(fixture.componentInstance['modo']()).toBe('lectura');
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [RolesRegistroComponent],
      providers: providers(rol, { editar: true, eliminar: true }, null),
    }).compileComponents();
    const nuevo = TestBed.createComponent(RolesRegistroComponent);
    nuevo.detectChanges();
    expect(nuevo.componentInstance['modo']()).toBe('edicion');
  });

  it('Editar cambia a edición y Cancelar vuelve a lectura sin recargar', () => {
    const el = fixture.nativeElement as HTMLElement;
    const boton = (texto: string) => [...el.querySelectorAll<HTMLButtonElement>('ui-form-actions button')]
      .find((elemento) => elemento.textContent?.trim() === texto);
    expect(fixture.componentInstance['modo']()).toBe('lectura');
    boton('Editar')?.click();
    fixture.detectChanges();
    expect(fixture.componentInstance['modo']()).toBe('edicion');
    boton('Cancelar')?.click();
    fixture.detectChanges();
    expect(fixture.componentInstance['modo']()).toBe('lectura');
    expect(TestBed.inject(RolService).obtener).toHaveBeenCalledTimes(1);
  });

  it('muestra Sin permisos asignados cuando el rol no tiene permisos', async () => {
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [RolesRegistroComponent],
      providers: providers({ ...rol, permisos: [] }, { editar: true, eliminar: false }),
    }).compileComponents();
    const vacio = TestBed.createComponent(RolesRegistroComponent);
    vacio.detectChanges();
    const permisos = (vacio.nativeElement as HTMLElement).querySelector('ui-section[titulo="Permisos"]');
    expect(permisos?.textContent).toContain('Sin permisos asignados');
    expect(permisos?.textContent).toContain('0 de 3 permisos');
  });
});
