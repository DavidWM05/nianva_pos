import { ComponentFixture, DeferBlockBehavior, DeferBlockState, TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { AuditLogSource, ToastService } from '@nianva/ui-shared';
import { proveedoresDePantalla } from '../../../../testing/proveedores-pantalla';
import { of, throwError } from 'rxjs';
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

import { AuthStateService } from '../../../../auth/auth-state.service';
import { Usuario } from '@nianva/domain-sesion';
import { RolService, SucursalService, UsuarioAdmin, UsuarioAdminService } from '@nianva/domain-administracion';
import { UsuariosRegistroComponent } from './usuarios-registro.component';

describe('UsuariosRegistroComponent', () => {
  let fixture: ComponentFixture<UsuariosRegistroComponent>;
  let usuarioService: {
    obtener: ReturnType<typeof vi.fn>;
    actualizar: ReturnType<typeof vi.fn>;
    desactivarDosFactor: ReturnType<typeof vi.fn>;
  };
  let toastService: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };

  const usuario: UsuarioAdmin = {
    id: 6,
    nombre: 'Carlos',
    apellido: 'Ruiz',
    alias: null,
    correo: 'carlos@test.com',
    telefono: null,
    activo: true,
    ultimo_login: null,
    dos_factor_confirmado: false,
    sucursal: null,
    roles: [],
  };

  const admin: Usuario = {
    id: 1,
    nombre: 'Ana',
    apellido: null,
    correo: 'ana@test.com',
    tenant_id: 1,
    sucursal_id: 1,
    es_superadmin: false,
    roles: ['admin'],
    requiere_dos_factor: true,
    dos_factor_confirmado: false,
  };

  function providers(
    permisos: { editar: boolean; eliminar: boolean },
    usuarioObjetivo: UsuarioAdmin,
    adminActual: Usuario,
    id: string | null = '6',
  ) {
    usuarioService = {
      obtener: vi.fn().mockReturnValue(of({ usuario: usuarioObjetivo, permisos })),
      actualizar: vi.fn(),
      desactivarDosFactor: vi.fn().mockReturnValue(of({ ...usuarioObjetivo, dos_factor_confirmado: false })),
    };
    toastService = { success: vi.fn(), error: vi.fn() };

    return [
      provideAnimationsAsync(),
      ...proveedoresDePantalla(),
      { provide: UsuarioAdminService, useValue: usuarioService },
      { provide: AuditLogSource, useValue: { listar: vi.fn().mockReturnValue(of([])) } },
      { provide: ToastService, useValue: toastService },
      { provide: SucursalService, useValue: { listar: vi.fn().mockReturnValue(of([])) } },
      { provide: RolService, useValue: { listarTodos: vi.fn().mockReturnValue(of([])) } },
      { provide: AuthStateService, useValue: { usuario: vi.fn().mockReturnValue(adminActual) } },
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap(id === null ? {} : { id }) } } },
    ];
  }

  async function crearComponente(
    usuarioObjetivo: UsuarioAdmin = usuario,
    permisos: { editar: boolean; eliminar: boolean } = { editar: true, eliminar: true },
    adminActual: Usuario = admin,
    id: string | null = '6',
  ): Promise<void> {
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [UsuariosRegistroComponent],
      deferBlockBehavior: DeferBlockBehavior.Manual,
      providers: providers(permisos, usuarioObjetivo, adminActual, id),
    }).compileComponents();

    fixture = TestBed.createComponent(UsuariosRegistroComponent);
    fixture.detectChanges();
  }

  beforeEach(async () => {
    await crearComponente();
  });

  // Corrección UI-20 (H7d): Datos generales va en el cuerpo; Auditoría es la única pestaña.
  it('renderiza las 2 pestañas y el nombre del usuario', () => {
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('h1')?.textContent?.trim()).toBe('Carlos Ruiz');
    expect(el.textContent?.split('Carlos Ruiz')).toHaveLength(2);
    const datos = el.querySelector('ui-section[cuerpo]');
    expect(datos?.textContent).toContain('carlos@test.com');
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

  // Corrección UI-20 (H7d): datos visibles en lectura, sin formulario editable.
  it('sin permiso de editar, muestra el mismo formulario deshabilitado (visualizar), no lo oculta', async () => {
    await crearComponente(usuario, { editar: false, eliminar: false });

    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('No tienes permiso para editar usuarios');

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('ui-section[cuerpo]')?.textContent).toContain('carlos@test.com');
    expect([...el.querySelectorAll('button')].some(boton => boton.textContent?.trim() === 'Editar')).toBe(false);
    expect(el.querySelector('input:enabled, textarea:enabled, select:enabled')).toBeNull();
    fixture.componentInstance['editar']();
    fixture.detectChanges();
    expect(fixture.componentInstance['modo']()).toBe('lectura');
    expect(el.querySelector('input:enabled, textarea:enabled, select:enabled')).toBeNull();
  });

  it('sin 2FA activo en el usuario objetivo, no ofrece desactivarlo', async () => {
    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).not.toContain('Desactivar 2FA de este usuario');
  });

  it('sin permiso de editar, no ofrece desactivar 2FA aunque el usuario lo tenga activo', async () => {
    await crearComponente({ ...usuario, dos_factor_confirmado: true }, { editar: false, eliminar: false });

    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).not.toContain('Desactivar 2FA de este usuario');
  });

  it('con 2FA activo y el admin sin 2FA propio, desactiva directo sin pedir codigo', async () => {
    await crearComponente({ ...usuario, dos_factor_confirmado: true }, { editar: true, eliminar: true }, { ...admin, dos_factor_confirmado: false });

    [...(fixture.nativeElement as HTMLElement).querySelectorAll('button')]
      .find((boton) => boton.textContent?.trim() === 'Editar')?.click();
    fixture.detectChanges();
    fixture.componentInstance.iniciarDesactivar2fa();

    expect(usuarioService.desactivarDosFactor).toHaveBeenCalledWith(usuario.id, undefined);
    expect(toastService.success).toHaveBeenCalledWith('Se desactivó la verificación en dos pasos de este usuario.');
  });

  it('con 2FA activo y el admin CON 2FA propio, primero pide el TOTP del admin', async () => {
    await crearComponente({ ...usuario, dos_factor_confirmado: true }, { editar: true, eliminar: true }, { ...admin, dos_factor_confirmado: true });
    fixture.detectChanges();

    [...(fixture.nativeElement as HTMLElement).querySelectorAll('button')]
      .find((boton) => boton.textContent?.trim() === 'Editar')?.click();
    fixture.detectChanges();
    fixture.componentInstance.iniciarDesactivar2fa();
    fixture.detectChanges();

    expect(usuarioService.desactivarDosFactor).not.toHaveBeenCalled();
    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('confirma TU código de verificación actual');

    fixture.componentInstance.onCodigoDesactivar2fa('123456');

    expect(usuarioService.desactivarDosFactor).toHaveBeenCalledWith(usuario.id, '123456');
  });

  it('un codigo invalido muestra un error claro y no desactiva nada', async () => {
    await crearComponente({ ...usuario, dos_factor_confirmado: true }, { editar: true, eliminar: true }, { ...admin, dos_factor_confirmado: true });
    usuarioService.desactivarDosFactor.mockReturnValue(throwError(() => ({ status: 422 })));

    [...(fixture.nativeElement as HTMLElement).querySelectorAll('button')]
      .find((boton) => boton.textContent?.trim() === 'Editar')?.click();
    fixture.detectChanges();
    fixture.componentInstance.iniciarDesactivar2fa();
    fixture.componentInstance.onCodigoDesactivar2fa('000000');
    fixture.detectChanges();

    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('Código inválido.');
  });

  it('si el usuario objetivo requiere 2FA por su rol, el backend rechaza y se muestra un toast', async () => {
    await crearComponente({ ...usuario, dos_factor_confirmado: true }, { editar: true, eliminar: true }, { ...admin, dos_factor_confirmado: false });
    usuarioService.desactivarDosFactor.mockReturnValue(throwError(() => ({ status: 403 })));

    [...(fixture.nativeElement as HTMLElement).querySelectorAll('button')]
      .find((boton) => boton.textContent?.trim() === 'Editar')?.click();
    fixture.detectChanges();
    fixture.componentInstance.iniciarDesactivar2fa();

    expect(toastService.error).toHaveBeenCalledWith('La verificación en dos pasos es obligatoria para el rol de este usuario.');
  });

  it('sin :id arranca en edición; con :id arranca en lectura', async () => {
    expect(fixture.componentInstance['modo']()).toBe('lectura');
    await crearComponente(usuario, { editar: true, eliminar: true }, admin, null);
    expect(fixture.componentInstance['modo']()).toBe('edicion');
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
    expect(TestBed.inject(UsuarioAdminService).obtener).toHaveBeenCalledTimes(1);
  });
});
