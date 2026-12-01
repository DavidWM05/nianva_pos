import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';

import { RegistroComponent } from './registro.component';

describe('RegistroComponent: Guardar en la barra', () => {
  function crear(formulario?: string, guardarDeshabilitado = false) {
    const fixture = TestBed.createComponent(RegistroComponent);
    const guardar = vi.fn();
    fixture.componentInstance.guardar.subscribe(guardar);
    fixture.componentRef.setInput('modo', 'edicion');
    if (formulario !== undefined) {
      fixture.componentRef.setInput('formulario', formulario);
    }
    fixture.componentRef.setInput('guardarDeshabilitado', guardarDeshabilitado);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const boton = el.querySelector<HTMLButtonElement>('ui-form-actions ui-btn-enviar button');
    if (boton === null) {
      throw new Error('La barra del registro no contiene el botón Guardar.');
    }
    expect(boton.textContent?.trim()).toBe('Guardar');
    return { boton, guardar };
  }

  it('con formulario, Guardar permite el submit nativo y no emite guardar', () => {
    const { boton, guardar } = crear('x');
    expect(boton.type).toBe('submit');
    expect(boton.getAttribute('form')).toBe('x');
    expect(boton.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))).toBe(true);
    expect(guardar).not.toHaveBeenCalled();
  });

  it('sin formulario, Guardar emite guardar', () => {
    const { boton, guardar } = crear();
    boton.click();
    expect(guardar).toHaveBeenCalledTimes(1);
  });

  it('guardarDeshabilitado deshabilita Guardar', () => {
    const { boton } = crear('x', true);
    expect(boton.disabled).toBe(true);
  });
});
