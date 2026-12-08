import { TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { MotivoAjusteService } from '@nianva/domain-inventario';
import { REGISTRO_NAVEGACION } from '@nianva/ui-layout';
import { ToastService } from '@nianva/ui-shared';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { MotivosAjusteRegistroComponent } from './motivos-ajuste-registro.component';

/** D28: alta y detalle de un motivo de ajuste. */
describe('MotivosAjusteRegistroComponent', () => {
  function crear(id: string | null, servicio: Partial<Record<keyof MotivoAjusteService, unknown>>) {
    TestBed.configureTestingModule({
      imports: [MotivosAjusteRegistroComponent],
      providers: [
        provideAnimationsAsync(),
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap(id === null ? {} : { id }), queryParamMap: convertToParamMap({}) } } },
        { provide: MotivoAjusteService, useValue: servicio },
        { provide: ToastService, useValue: { success: vi.fn(), error: vi.fn() } },
        { provide: REGISTRO_NAVEGACION, useValue: [{ clave: 'motivos-ajuste', ruta: 'inventario/motivos-ajuste', nombre: 'Motivos de ajuste', icono: 'pi pi-sliders-h' }] },
      ],
    });
    const fixture = TestBed.createComponent(MotivosAjusteRegistroComponent);
    fixture.detectChanges();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  it('crea el motivo con su tipo y abre su detalle', () => {
    const crearMotivo = vi.fn(() => of({ id: 12, nombre: 'Muestra', tipo: 'merma', activo: true }));
    const { fixture } = crear(null, { crear: crearMotivo });
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    fixture.componentInstance['guardar']({ nombre: 'Muestra', tipo: 'merma' });

    expect(crearMotivo).toHaveBeenCalledWith({ nombre: 'Muestra', tipo: 'merma' });
    expect(navegar).toHaveBeenCalledWith(['/inventario/motivos-ajuste', 12]);
  });

  it('ofrece merma y ajuste, con merma por omisión', () => {
    const { fixture } = crear(null, {});

    const tipo = fixture.componentInstance['campos']().find((campo) => campo.name === 'tipo');
    expect(tipo?.options?.map((opcion) => opcion.value)).toEqual(['merma', 'ajuste']);
    expect(tipo?.defaultValue).toBe('merma');
  });

  it('muestra el tipo y el estado del motivo guardado', () => {
    const obtener = vi.fn(() => of({
      motivo: { id: 3, nombre: 'Corrección', tipo: 'ajuste', activo: false },
      permisos: { crear: true, editar: true, eliminar: true },
    }));
    const { el } = crear('3', { obtener });

    expect(obtener).toHaveBeenCalledWith(3);
    expect(el.textContent).toContain('Ajuste: corrige la existencia');
    expect(el.textContent).toContain('Inactivo');
  });
});
