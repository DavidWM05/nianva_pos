import { TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { Router, provideRouter } from '@angular/router';
import { RecetaService } from '@nianva/domain-produccion';
import { ToastService } from '@nianva/ui-shared';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { BUSCADOR_INSUMO, BUSCADOR_PRODUCTO, BUSCADOR_UNIDAD_MEDIDA, BUSCADOR_VARIANTE_DE_PRODUCTO } from '../../../../core/buscadores-entidad.tokens';
import { proveedoresDePantalla } from '../../../../testing/proveedores-pantalla';
import { RecetaFormComponent } from './receta-form.component';

describe('caracterizacion de RecetaFormComponent', () => {
  it('mantiene cantidades decimales y el orden de los ingredientes al crear', async () => {
    const recetaService = { crear: vi.fn().mockReturnValue(of({ id: 10 })) };
    await TestBed.configureTestingModule({
      imports: [RecetaFormComponent],
      providers: [
        ...proveedoresDePantalla(),
        provideAnimationsAsync(),
        provideRouter([]),
        { provide: RecetaService, useValue: recetaService },
        { provide: ToastService, useValue: { success: vi.fn(), error: vi.fn(), warn: vi.fn() } },
        { provide: BUSCADOR_PRODUCTO, useValue: { buscar: vi.fn().mockReturnValue(of([])), obtener: vi.fn() } },
        { provide: BUSCADOR_VARIANTE_DE_PRODUCTO, useValue: { hijosDe: vi.fn().mockReturnValue(of([])) } },
        { provide: BUSCADOR_INSUMO, useValue: { buscar: vi.fn().mockReturnValue(of([])), obtener: vi.fn().mockReturnValue(of({ id: 3, nombre: 'Harina' })) } },
        { provide: BUSCADOR_UNIDAD_MEDIDA, useValue: { buscar: vi.fn().mockReturnValue(of([])), obtener: vi.fn().mockReturnValue(of({ id: 5, nombre: 'Kilogramo' })) } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(RecetaFormComponent);
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    fixture.detectChanges();

    fixture.componentInstance.onVarianteSeleccionada(8);
    fixture.componentInstance['nombre'].set('Pan de caja');
    fixture.componentInstance['insumoStagingId'].set(3);
    fixture.componentInstance['unidadMedidaStagingId'].set(5);
    fixture.componentInstance['cantidadStaging'].set(2.5);
    fixture.componentInstance.agregarIngrediente();
    fixture.componentInstance['insumoStagingId'].set(3);
    fixture.componentInstance['unidadMedidaStagingId'].set(5);
    fixture.componentInstance['cantidadStaging'].set(0.25);
    fixture.componentInstance.agregarIngrediente();
    fixture.componentInstance.crear();

    expect(recetaService.crear).toHaveBeenCalledWith({
      variante_id: 8,
      nombre: 'Pan de caja',
      rendimiento: 1,
      descripcion: null,
      instrucciones: null,
      ingredientes: [
        { insumo_id: 3, cantidad: 2.5, unidad_medida_id: 5 },
        { insumo_id: 3, cantidad: 0.25, unidad_medida_id: 5 },
      ],
    });
  });
});
