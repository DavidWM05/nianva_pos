import { By } from '@angular/platform-browser';
import { BuscadorEntidad, EntidadSelectorComponent } from '@nianva/ui-shared';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';

import { FiltroRelacionComponent } from './filtro-relacion.component';

describe('FiltroRelacionComponent', () => {
  const buscador = {
    buscar: () => of([{ id: 3, nombre: 'Bebidas' }]),
    obtener: (id: number) => of({ id, nombre: 'Bebidas' }),
  } as BuscadorEntidad;

  it('delega la busqueda al buscador y reemite la seleccion', async () => {
    await TestBed.configureTestingModule({ imports: [FiltroRelacionComponent] }).compileComponents();
    const fixture = TestBed.createComponent(FiltroRelacionComponent);
    fixture.componentRef.setInput('buscador', buscador);
    fixture.componentRef.setInput('etiqueta', 'Categoría');
    fixture.detectChanges();

    const selector = fixture.debugElement.query(By.directive(EntidadSelectorComponent))
      .componentInstance as EntidadSelectorComponent;
    const emitir = vi.fn();
    fixture.componentInstance.seleccionado.subscribe(emitir);

    selector.onSeleccionar({ id: 3, nombre: 'Bebidas' });

    expect(fixture.nativeElement.textContent).toContain('Categoría');
    expect(emitir).toHaveBeenCalledWith(3);
  });
});
