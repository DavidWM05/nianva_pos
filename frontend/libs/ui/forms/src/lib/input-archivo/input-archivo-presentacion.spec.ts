import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';

import { InputArchivoComponent } from './input-archivo.component';

describe('Presentación del selector de imagen', () => {
  it('abre el control nativo oculto con un botón en español y anuncia el estado vacío', () => {
    const fixture = TestBed.createComponent(InputArchivoComponent);
    fixture.componentRef.setInput('etiqueta', 'Imagen');
    fixture.detectChanges();

    const elemento: HTMLElement = fixture.nativeElement;
    const control = elemento.querySelector('input[type="file"]') as HTMLInputElement;
    const abrir = vi.spyOn(control, 'click').mockImplementation(() => undefined);
    expect(control.hidden).toBe(true);
    expect(elemento.textContent).toContain('Sin archivo');
    const boton = [...elemento.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Elegir imagen');
    boton?.click();
    expect(abrir).toHaveBeenCalledOnce();
  });

  it('muestra el nombre y la vista previa y permite quitar la imagen', () => {
    const fixture = TestBed.createComponent(InputArchivoComponent);
    fixture.componentRef.setInput('etiqueta', 'Imagen');
    fixture.componentRef.setInput('vistaPrevia', '/imagen.png');
    fixture.componentRef.setInput('nombre', 'imagen.png');
    fixture.detectChanges();

    const elemento: HTMLElement = fixture.nativeElement;
    expect(elemento.textContent).toContain('imagen.png');
    expect(elemento.querySelector('img')?.getAttribute('src')).toBe('/imagen.png');
    const quitar = vi.fn();
    fixture.componentRef.instance.quitado.subscribe(quitar);
    [...elemento.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Quitar')?.click();
    expect(quitar).toHaveBeenCalledOnce();
  });
});
