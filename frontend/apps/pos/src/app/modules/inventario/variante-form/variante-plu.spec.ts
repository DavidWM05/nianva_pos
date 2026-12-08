import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { DynamicFormComponent } from '@nianva/ui-shared';
import { describe, expect, it, vi } from 'vitest';

import { proveedoresDePantalla } from '../../../testing/proveedores-pantalla';
import { VarianteFormComponent } from './variante-form.component';

// D5 (D21): el PLU de la variante, para las etiquetas de báscula; vacío se manda como null.

async function crear(valorInicial: Record<string, unknown> | null) {
  await TestBed.configureTestingModule({
    imports: [VarianteFormComponent],
    providers: [...proveedoresDePantalla()],
  }).compileComponents();
  const fixture = TestBed.createComponent(VarianteFormComponent);
  fixture.componentRef.setInput('valorInicial', valorInicial);
  fixture.componentInstance.ngOnChanges();
  fixture.detectChanges();
  const guardar = vi.spyOn(fixture.componentInstance.guardar, 'emit');
  const formulario = fixture.debugElement.query(By.directive(DynamicFormComponent)).componentInstance as DynamicFormComponent;

  return { fixture, guardar, formulario };
}

describe('VarianteFormComponent · PLU', () => {
  it('muestra el PLU guardado y lo manda al guardar', async () => {
    const { fixture, guardar, formulario } = await crear({ id: 1, producto_id: 1, codigo_barras: '750', activo: true, plu: '123' });
    const campo = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>('#plu');

    expect(campo?.value).toBe('123');
    formulario.onSubmit();

    expect(guardar).toHaveBeenCalledWith(expect.objectContaining({ plu: '123' }));
  });

  it('vacío se manda como null', async () => {
    const { guardar, formulario } = await crear(null);

    formulario.onSubmit();

    expect(guardar).toHaveBeenCalledWith(expect.objectContaining({ plu: null }));
  });
});
