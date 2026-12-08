import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { DynamicFormComponent } from '@nianva/ui-shared';
import { describe, expect, it, vi } from 'vitest';

import { proveedoresDePantalla } from '../../../testing/proveedores-pantalla';
import { VarianteFormComponent } from './variante-form.component';

// D5: la unidad de la variante decide si acepta cantidades con decimales. Una variante nueva nace
// con la del perfil (o pieza); al editar solo se manda si cambió.

const UNIDADES = [
  { id: 1, nombre: 'Pieza', abreviatura: 'pz' },
  { id: 2, nombre: 'Kilogramo', abreviatura: 'kg' },
];

async function crear(valorInicial: Record<string, unknown> | null, unidades = UNIDADES, unidadPorDefecto: number | null = 2) {
  await TestBed.configureTestingModule({
    imports: [VarianteFormComponent],
    providers: [...proveedoresDePantalla()],
  }).compileComponents();
  const fixture = TestBed.createComponent(VarianteFormComponent);
  fixture.componentRef.setInput('valorInicial', valorInicial);
  fixture.componentRef.setInput('unidades', unidades);
  fixture.componentRef.setInput('unidadPorDefecto', unidadPorDefecto);
  fixture.componentInstance.ngOnChanges();
  fixture.detectChanges();
  const guardar = vi.spyOn(fixture.componentInstance.guardar, 'emit');
  const formulario = fixture.debugElement.query(By.directive(DynamicFormComponent)).componentInstance as DynamicFormComponent;

  return { fixture, guardar, formulario, el: fixture.nativeElement as HTMLElement };
}

describe('VarianteFormComponent · unidad', () => {
  it('una variante nueva nace con la unidad por defecto y la manda', async () => {
    const { el, guardar, formulario } = await crear(null);

    expect(el.textContent).toContain('Unidad de medida');
    formulario.onSubmit();

    expect(guardar).toHaveBeenCalledWith(expect.objectContaining({ unidad_medida_id: 2 }));
  });

  it('al editar muestra la unidad guardada y no la manda si no cambió', async () => {
    const { fixture, guardar, formulario } = await crear({ id: 1, producto_id: 1, codigo_barras: '750', activo: true, unidad_medida_id: 1 });

    expect(fixture.componentInstance['unidad'].value).toBe(1);
    formulario.onSubmit();

    expect(guardar.mock.calls[0][0]).not.toHaveProperty('unidad_medida_id');
  });

  it('al editar manda la unidad si cambió, también a pieza (null)', async () => {
    const { fixture, guardar, formulario } = await crear({ id: 1, producto_id: 1, codigo_barras: '750', activo: true, unidad_medida_id: 2 });

    fixture.componentInstance['unidad'].setValue(null);
    formulario.onSubmit();

    expect(guardar).toHaveBeenCalledWith(expect.objectContaining({ unidad_medida_id: null }));
  });

  it('sin catálogo de unidades no muestra el selector ni manda el campo', async () => {
    const { el, guardar, formulario } = await crear(null, [], null);

    expect(el.textContent).not.toContain('Unidad de medida');
    formulario.onSubmit();

    expect(guardar.mock.calls[0][0]).not.toHaveProperty('unidad_medida_id');
  });
});
