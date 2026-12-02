import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { FiltroBusquedaComponent } from './filtro-busqueda.component';

describe('FiltroBusquedaComponent', () => {
  let fixture: ComponentFixture<FiltroBusquedaComponent>;

  beforeEach(async () => {
    vi.useFakeTimers();
    await TestBed.configureTestingModule({ imports: [FiltroBusquedaComponent] }).compileComponents();
    fixture = TestBed.createComponent(FiltroBusquedaComponent);
    fixture.componentRef.setInput('etiqueta', 'Buscar por nombre o código');
    fixture.detectChanges();
  });

  afterEach(() => vi.useRealTimers());

  it('emite despues de la espera, no en cada tecla', () => {
    const emitir = vi.fn();
    fixture.componentInstance.cambio.subscribe(emitir);
    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    input.value = 'playera';
    input.dispatchEvent(new Event('input'));

    vi.advanceTimersByTime(299);
    expect(emitir).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(emitir).toHaveBeenCalledWith('playera');
  });

  it('conserva el valor inicial y el placeholder de la etiqueta', () => {
    fixture.componentRef.setInput('valor', 'inicial');
    fixture.componentRef.setInput('placeholder', 'Nombre o código...');
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    expect(input.value).toBe('inicial');
    expect(input.placeholder).toBe('Nombre o código...');
    expect(fixture.nativeElement.textContent).toContain('Buscar por nombre o código');
  });
});
