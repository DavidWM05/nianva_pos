import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';

import { InputArchivoComponent } from './input-archivo.component';

describe('InputArchivoComponent', () => {
  it('identifica el control y emite el archivo seleccionado', () => {
    const fixture = TestBed.createComponent(InputArchivoComponent);
    fixture.componentRef.setInput('etiqueta', 'Imagen');
    fixture.componentRef.setInput('aceptar', 'image/png');
    fixture.detectChanges();

    const emitir = vi.fn();
    fixture.componentInstance.seleccionado.subscribe(emitir);
    const control: HTMLInputElement = fixture.nativeElement.querySelector('input[type="file"]');
    expect(control).not.toBeNull();
    expect(control.labels?.[0].textContent?.trim()).toBe('Imagen');
    expect(control.accept).toBe('image/png');
    const imagen = new File(['png'], 'imagen.png', { type: 'image/png' });
    Object.defineProperty(control, 'files', { value: { item: () => imagen } });
    control.dispatchEvent(new Event('change'));
    expect(emitir).toHaveBeenCalledWith(imagen);
  });

  it('deshabilita el control cuando se le solicita', () => {
    const fixture = TestBed.createComponent(InputArchivoComponent);
    fixture.componentRef.setInput('etiqueta', 'Imagen');
    fixture.componentRef.setInput('deshabilitado', true);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('input[type="file"]')?.disabled).toBe(true);
  });
});
