import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { IMPRESO_DE_EJEMPLO } from '../impreso-de-ejemplo';
import { Impreso } from '../impreso.types';
import { ImpresoComponent } from './impreso.component';

// Una remisión (el traspaso entre sucursales, C4) lleva al pie una línea de firma por persona:
// quien envía y quien recibe. Sin firmas, el impreso queda como antes. Un documento sin totales
// ni pagos (un traspaso en tránsito) no deja una tabla vacía.

function montar(impreso: Impreso): HTMLElement {
  TestBed.configureTestingModule({ imports: [ImpresoComponent] });
  const fixture = TestBed.createComponent(ImpresoComponent);
  fixture.componentRef.setInput('impreso', impreso);
  fixture.componentRef.setInput('formato', 'carta');
  fixture.detectChanges();

  return fixture.nativeElement as HTMLElement;
}

describe('ImpresoComponent: firmas de una remisión', () => {
  it('pinta una línea por firma con su etiqueta y el nombre si se conoce', () => {
    const raiz = montar({
      ...IMPRESO_DE_EJEMPLO,
      firmas: [{ etiqueta: 'Envía', nombre: 'Elena Envía' }, { etiqueta: 'Recibe', nombre: null }],
    });

    const firmas = [...raiz.querySelectorAll('.ui-impreso__firma')].map((firma) =>
      [...firma.querySelectorAll('p')].map((parrafo) => parrafo.textContent?.trim()));
    expect(firmas).toEqual([['Envía', 'Elena Envía'], ['Recibe']]);
    expect(raiz.querySelectorAll('.ui-impreso__linea-firma')).toHaveLength(2);
  });

  it('sin firmas no pinta el bloque', () => {
    expect(montar(IMPRESO_DE_EJEMPLO).querySelector('.ui-impreso__firmas')).toBeNull();
  });

  it('sin totales ni pagos no deja la tabla de totales vacía', () => {
    const raiz = montar({ ...IMPRESO_DE_EJEMPLO, totales: [], pagos: [] });

    expect(raiz.querySelector('.ui-impreso__totales')).toBeNull();
    expect(raiz.querySelector('.ui-impreso__tabla')).not.toBeNull();
  });
});
