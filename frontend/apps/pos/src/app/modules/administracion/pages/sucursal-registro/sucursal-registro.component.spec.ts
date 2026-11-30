import { TestBed } from '@angular/core/testing';
import { Router, convertToParamMap, provideRouter } from '@angular/router';
import { ActivatedRoute } from '@angular/router';
import { SucursalAdminService } from '@nianva/domain-administracion';
import { ConfirmDialogService, ToastService } from '@nianva/ui-shared';
import { REGISTRO_NAVEGACION } from '@nianva/ui-layout';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { SucursalRegistroComponent } from './sucursal-registro.component';

describe('SucursalRegistroComponent', () => {
  let crear: ReturnType<typeof vi.fn>;
  let obtener: ReturnType<typeof vi.fn>;
  let actualizar: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    crear = vi.fn(() => of({ id: 7, nombre: 'Norte', direccion: null, telefono: null, activo: true }));
    obtener = vi.fn(() => of({ id: 7, nombre: 'Norte', direccion: 'Calle 1', telefono: '555', activo: true }));
    actualizar = vi.fn(() => of({ id: 7, nombre: 'Norte', direccion: 'Calle 1', telefono: '555', activo: true }));
    TestBed.configureTestingModule({
      imports: [SucursalRegistroComponent],
      providers: [
        provideRouter([]),
        { provide: SucursalAdminService, useValue: { crear, obtener, actualizar, cambiarEstado: vi.fn() } },
        { provide: ToastService, useValue: { success: vi.fn(), error: vi.fn() } },
        { provide: ConfirmDialogService, useValue: { confirm: vi.fn().mockResolvedValue(true) } },
        {
          provide: REGISTRO_NAVEGACION,
          useValue: [{ clave: 'sucursales', ruta: 'sucursales', nombre: 'Sucursales', icono: 'pi pi-building' }],
        },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({}) } },
        },
      ],
    });
  });

  it('envía nombre y campos opcionales vacíos como null', () => {
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(SucursalRegistroComponent);
    fixture.detectChanges();
    const componente = fixture.componentInstance as unknown as Record<string, { set(value: string): void }> & {
      guardar(): void;
    };
    componente['nombre'].set(' Norte ');
    componente['guardar']();

    expect(crear).toHaveBeenCalledWith({ nombre: 'Norte', direccion: null, telefono: null });
  });

  it('en /:id carga la sucursal y arranca en lectura', () => {
    TestBed.overrideProvider(ActivatedRoute, {
      useValue: { snapshot: { paramMap: convertToParamMap({ id: '7' }) } },
    });
    const fixture = TestBed.createComponent(SucursalRegistroComponent);
    fixture.detectChanges();

    expect(obtener).toHaveBeenCalledWith(7);
    expect(fixture.componentInstance['modo']()).toBe('lectura');
    expect(fixture.nativeElement.textContent).toContain('Norte');
  });
});
