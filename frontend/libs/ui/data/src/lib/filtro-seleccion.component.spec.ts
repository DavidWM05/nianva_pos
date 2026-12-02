import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';

import { FiltroSeleccionComponent } from './filtro-seleccion.component';

describe('FiltroSeleccionComponent', () => {
  async function crear() {
    await TestBed.configureTestingModule({ imports: [FiltroSeleccionComponent] }).compileComponents();
    const fixture = TestBed.createComponent(FiltroSeleccionComponent);
    fixture.componentRef.setInput('etiqueta', 'Estado');
    fixture.componentRef.setInput('opciones', [
      { label: 'Solo activos', value: 'true' },
      { label: 'Solo inactivos', value: 'false' },
      { label: 'Todos', value: '' },
    ]);
    fixture.detectChanges();

    return fixture;
  }

  it('emite el valor elegido', async () => {
    const fixture = await crear();
    const emitir = vi.fn();
    fixture.componentInstance.cambio.subscribe(emitir);

    fixture.componentInstance.onCambio('false');

    expect(emitir).toHaveBeenCalledWith('false');
  });

  it('pinta la etiqueta y las opciones', async () => {
    const fixture = await crear();
    const texto = fixture.nativeElement.textContent ?? '';

    expect(texto).toContain('Estado');
    expect(fixture.nativeElement.querySelector('ui-select-filtro')).not.toBeNull();
  });
});
