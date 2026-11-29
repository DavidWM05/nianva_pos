import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { SucursalAdminService } from '@nianva/domain-administracion';
import { ToastService } from '@nianva/ui-feedback';
import { REGISTRO_NAVEGACION } from '@nianva/ui-layout';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { SucursalCrearComponent } from './sucursal-crear.component';

describe('SucursalCrearComponent', () => {
  let crear: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    crear = vi.fn(() => of({ id: 7, nombre: 'Norte', direccion: null, telefono: null, activo: true }));
    TestBed.configureTestingModule({
      imports: [SucursalCrearComponent],
      providers: [
        provideRouter([]),
        { provide: SucursalAdminService, useValue: { crear } },
        { provide: ToastService, useValue: { success: vi.fn() } },
        { provide: REGISTRO_NAVEGACION, useValue: [{ clave: 'sucursales', ruta: 'sucursales', nombre: 'Sucursales', icono: 'pi pi-building' }] },
      ],
    });
  });

  it('envía nombre y campos opcionales vacíos como null', () => {
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(SucursalCrearComponent);
    fixture.detectChanges();
    const componente = fixture.componentInstance as unknown as Record<string, { set(value: string): void }> & { guardar(): void };
    componente['nombre'].set(' Norte ');
    componente.guardar();

    expect(crear).toHaveBeenCalledWith({ nombre: 'Norte', direccion: null, telefono: null });
  });
});
