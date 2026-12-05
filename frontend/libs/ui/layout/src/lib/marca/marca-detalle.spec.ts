import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { MarcaComponent } from './marca.component';

// UI-22 (UI19-I1): la marca puede llevar un detalle debajo del nombre (el plan en la barra
// lateral), con los estilos en la lib y no en la pantalla (UI-16).
function crear(detalle: string | null, nombreVisible = true): HTMLElement {
  TestBed.configureTestingModule({ imports: [MarcaComponent] });
  const fixture = TestBed.createComponent(MarcaComponent);
  fixture.componentRef.setInput('detalle', detalle);
  fixture.componentRef.setInput('nombreVisible', nombreVisible);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('detalle de la marca', () => {
  it('pinta el detalle después del nombre', () => {
    const el = crear('Avanzado');

    expect(el.querySelector('.ui-marca__nombre')?.nextElementSibling?.matches('.ui-marca__detalle')).toBe(true);
    expect(el.querySelector('.ui-marca__detalle')?.textContent?.trim()).toBe('Avanzado');
  });

  it('sin detalle o sin nombre visible, no pinta el detalle', () => {
    expect(crear(null).querySelector('.ui-marca__detalle')).toBeNull();
    TestBed.resetTestingModule();
    expect(crear('Avanzado', false).querySelector('.ui-marca__detalle')).toBeNull();
  });
});
