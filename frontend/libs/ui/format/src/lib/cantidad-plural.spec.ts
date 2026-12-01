import { TestBed } from '@angular/core/testing';
import { expect, it } from 'vitest';

import { CantidadPipe } from './cantidad.pipe';
import { provideFormatoRegional } from './formato-regional';

it.each([[1, '1 unidad'], [2, '2 unidades'], [1.5, '1.5 unidades'], [0, '0 unidades']])(
  'selecciona la unidad por cantidad %s',
  (valor, esperado) => {
    TestBed.configureTestingModule({ providers: [provideFormatoRegional()] });
    const pipe = TestBed.runInInjectionContext(() => new CantidadPipe());
    expect(Reflect.apply(pipe.transform, pipe, [valor, 'unidad', 'unidades'])).toBe(esperado);
  },
);
