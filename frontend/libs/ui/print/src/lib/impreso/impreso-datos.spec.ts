import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { IMPRESO_DE_EJEMPLO } from '../impreso-de-ejemplo';
import { Impreso } from '../impreso.types';
import { ImpresoComponent } from './impreso.component';

// Datos propios del documento bajo el encabezado común: en la remisión de un traspaso, el origen,
// el destino y el estado. Sin datos, el impreso queda como antes.

function montar(impreso: Impreso): HTMLElement {
  TestBed.configureTestingModule({ imports: [ImpresoComponent] });
  const fixture = TestBed.createComponent(ImpresoComponent);
  fixture.componentRef.setInput('impreso', impreso);
  fixture.detectChanges();

  return fixture.nativeElement as HTMLElement;
}

describe('ImpresoComponent: datos del documento', () => {
  it('pinta cada dato con su etiqueta, en orden', () => {
    const raiz = montar({
      ...IMPRESO_DE_EJEMPLO,
      datos: [{ etiqueta: 'Origen', valor: 'Centro' }, { etiqueta: 'Destino', valor: 'Norte' }],
    });

    const etiquetas = [...raiz.querySelectorAll('.ui-impreso__datos dt')].map((dt) => dt.textContent?.trim());
    const valores = [...raiz.querySelectorAll('.ui-impreso__datos dd')].map((dd) => dd.textContent?.trim());
    expect(etiquetas).toEqual(['Origen', 'Destino']);
    expect(valores).toEqual(['Centro', 'Norte']);
  });

  it('sin datos no pinta la lista', () => {
    expect(montar(IMPRESO_DE_EJEMPLO).querySelector('.ui-impreso__datos')).toBeNull();
  });
});
