import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { SOLO_LECTURA, UMBRAL_INDICADOR_MS } from '@nianva/ui-feedback';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { BtnEnviarComponent } from './btn-enviar.component';

@Component({
  standalone: true,
  imports: [BtnEnviarComponent],
  template: `
    <form (ngSubmit)="enviado.set(true)">
      <ui-btn-enviar [enviando]="enviando()" etiqueta="Guardar cambios" />
    </form>
  `,
})
class HostEnviarComponent {
  readonly enviando = signal(true);
  readonly enviado = signal(false);
}

// Con FormsModule, para que ngSubmit se emita de verdad y el caso del clic mida el envio.
@Component({
  standalone: true,
  imports: [BtnEnviarComponent, FormsModule],
  template: `
    <form (ngSubmit)="enviado.set(true)">
      <ui-btn-enviar [deshabilitado]="deshabilitado()" etiqueta="Confirmar abono" />
    </form>
  `,
})
class HostDeshabilitadoComponent {
  readonly deshabilitado = signal(true);
  readonly enviado = signal(false);
}

describe('BtnEnviarComponent', () => {
  beforeEach(async () => {
    vi.useFakeTimers();
    await TestBed.configureTestingModule({ imports: [BtnEnviarComponent, HostEnviarComponent] }).compileComponents();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  function render() {
    const fixture = TestBed.createComponent(BtnEnviarComponent);
    fixture.detectChanges();

    return fixture;
  }

  it('se deshabilita en el acto y no muestra el indicador antes del umbral', () => {
    const fixture = render();
    fixture.componentRef.setInput('enviando', true);
    fixture.detectChanges();

    const boton = fixture.nativeElement.querySelector('button') as HTMLButtonElement;

    expect(boton.disabled).toBe(true);
    expect(fixture.nativeElement.querySelector('.ui-btn-enviar__indicador')).toBeNull();

    vi.advanceTimersByTime(UMBRAL_INDICADOR_MS - 1);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.ui-btn-enviar__indicador')).toBeNull();

    vi.advanceTimersByTime(1);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.ui-btn-enviar__indicador')).not.toBeNull();
  });

  it('tiene type submit, etiqueta por defecto y etiqueta configurable', () => {
    const fixture = render();
    const boton = fixture.nativeElement.querySelector('button') as HTMLButtonElement;

    expect(boton.type).toBe('submit');
    expect(boton.textContent).toContain('Guardar');

    fixture.componentRef.setInput('etiqueta', 'Publicar');
    fixture.detectChanges();
    expect(boton.textContent).toContain('Publicar');
  });

  it('un clic mientras envia no dispara el submit', () => {
    const fixture = TestBed.createComponent(HostEnviarComponent);
    fixture.detectChanges();
    const boton = fixture.nativeElement.querySelector('button') as HTMLButtonElement;

    boton.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    expect(fixture.componentInstance.enviado()).toBe(false);
  });

  // Una condicion del formulario (por ejemplo, un abono sin monto) deshabilita el boton sin
  // que este enviando: sin indicador ni aria-busy, y el clic no envia.
  it('con deshabilitado queda deshabilitado sin indicador ni aria-busy, y el clic no envia', () => {
    const fixture = TestBed.createComponent(HostDeshabilitadoComponent);
    fixture.detectChanges();
    const boton = fixture.nativeElement.querySelector('button') as HTMLButtonElement;

    expect(boton.disabled).toBe(true);
    expect(boton.getAttribute('aria-busy')).not.toBe('true');

    vi.advanceTimersByTime(UMBRAL_INDICADOR_MS);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.ui-btn-enviar__indicador')).toBeNull();

    boton.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(fixture.componentInstance.enviado()).toBe(false);
  });

  it('al quitar deshabilitado se habilita y el clic envia', () => {
    const fixture = TestBed.createComponent(HostDeshabilitadoComponent);
    fixture.detectChanges();

    fixture.componentInstance.deshabilitado.set(false);
    fixture.detectChanges();
    const boton = fixture.nativeElement.querySelector('button') as HTMLButtonElement;

    expect(boton.disabled).toBe(false);
    boton.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.enviado()).toBe(true);
  });

  it('en solo lectura se deshabilita salvo que la accion lo permita', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [BtnEnviarComponent],
      providers: [{ provide: SOLO_LECTURA, useValue: signal(true) }],
    });
    const fixture = TestBed.createComponent(BtnEnviarComponent);
    fixture.detectChanges();
    const boton = fixture.nativeElement.querySelector('button') as HTMLButtonElement;

    expect(boton.disabled).toBe(true);
    fixture.componentRef.setInput('permiteSoloLectura', true);
    fixture.detectChanges();
    expect(boton.disabled).toBe(false);
  });
  it('formulario vincula el botón interno con el formulario', () => {
    const fixture = render();
    fixture.componentRef.setInput('formulario', 'x');
    fixture.detectChanges();

    const boton = (fixture.nativeElement as HTMLElement).querySelector('button');
    expect(boton?.getAttribute('form')).toBe('x');
  });

  it('sin formulario el botón interno omite el atributo form', () => {
    const fixture = render();
    const boton = (fixture.nativeElement as HTMLElement).querySelector('button');
    expect(boton?.hasAttribute('form')).toBe(false);
  });

});
