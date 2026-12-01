import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { DynamicFormComponent } from '@nianva/ui-shared';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { proveedoresDePantalla } from '../../../testing/proveedores-pantalla';
import { BUSCADOR_CATEGORIA, BUSCADOR_PRODUCTO, BUSCADOR_VARIANTE_DE_PRODUCTO } from '../../../core/buscadores-entidad.tokens';
import { ReglaPrecioFormComponent } from './regla-precio-form.component';

describe('ReglaPrecioFormComponent · edición', () => {
  async function montar() {
    const buscador = { buscar: () => of([]), obtener: vi.fn(), hijosDe: () => of([]) };
    await TestBed.configureTestingModule({
      imports: [ReglaPrecioFormComponent],
      providers: [
        ...proveedoresDePantalla(),
        { provide: BUSCADOR_CATEGORIA, useValue: buscador },
        { provide: BUSCADOR_PRODUCTO, useValue: buscador },
        { provide: BUSCADOR_VARIANTE_DE_PRODUCTO, useValue: buscador },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(ReglaPrecioFormComponent);
    fixture.componentRef.setInput('valorInicial', { nombre: 'Original', tipo: 'porcentaje' });
    fixture.detectChanges();
    const campoNombre = () => fixture.debugElement.query(By.directive(DynamicFormComponent)).componentInstance.form.get('nombre');
    return { fixture, campoNombre };
  }

  it('conserva el nombre capturado cuando solo cambia enviando o formulario', async () => {
    const { fixture, campoNombre } = await montar();
    campoNombre().setValue('Capturado');
    fixture.componentRef.setInput('enviando', true);
    fixture.detectChanges();
    expect(campoNombre().value).toBe('Capturado');
    fixture.componentRef.setInput('formulario', 'externo');
    fixture.detectChanges();
    expect(campoNombre().value).toBe('Capturado');
  });

  it('aplica el nombre del nuevo valorInicial', async () => {
    const { fixture, campoNombre } = await montar();
    campoNombre().setValue('Capturado');
    fixture.componentRef.setInput('valorInicial', { nombre: 'Otro', tipo: 'porcentaje' });
    fixture.detectChanges();
    expect(campoNombre().value).toBe('Otro');
  });
});
