import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { TamanoTextoService } from './tamano-texto.service';

describe('TamanoTextoService', () => {
  let servicio: TamanoTextoService;

  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-nv-tamano-texto');
    TestBed.configureTestingModule({});
    servicio = TestBed.inject(TamanoTextoService);
  });

  afterEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-nv-tamano-texto');
    vi.restoreAllMocks();
  });

  it('normal es el valor por defecto', () => {
    expect(servicio.preferencia()).toBe('normal');
    expect(servicio.preferenciaActual()).toBe('normal');
  });

  it('lee y escribe localStorage, y aplica el atributo en html', () => {
    localStorage.setItem('nv-tamano-texto', 'grande');
    servicio.inicializar();

    expect(servicio.preferenciaActual()).toBe('grande');
    expect(document.documentElement.getAttribute('data-nv-tamano-texto')).toBe('grande');

    servicio.establecer('muy-grande');
    expect(localStorage.getItem('nv-tamano-texto')).toBe('muy-grande');
    expect(document.documentElement.getAttribute('data-nv-tamano-texto')).toBe('muy-grande');
  });

  it('ignora valores inválidos', () => {
    localStorage.setItem('nv-tamano-texto', 'gigante');
    servicio.inicializar();

    expect(servicio.preferenciaActual()).toBe('normal');
    expect(document.documentElement.getAttribute('data-nv-tamano-texto')).toBe('normal');
  });

  it('funciona si localStorage está bloqueado', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('bloqueado'); });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('bloqueado'); });

    expect(() => servicio.inicializar()).not.toThrow();
    expect(servicio.preferenciaActual()).toBe('normal');
    expect(() => servicio.establecer('grande')).not.toThrow();
    expect(servicio.preferenciaActual()).toBe('grande');
    expect(document.documentElement.getAttribute('data-nv-tamano-texto')).toBe('grande');
  });
});
