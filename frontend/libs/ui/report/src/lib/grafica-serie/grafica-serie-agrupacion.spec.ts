import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { GraficaSerieComponent } from './grafica-serie.component';

// UI-22 (UI19-I5): con la serie de 12 meses las etiquetas son meses, no días.
describe('GraficaSerieComponent por mes', () => {
  it('etiqueta cada punto con su mes y año cuando la serie es mensual', () => {
    const fixture = TestBed.createComponent(GraficaSerieComponent);
    fixture.componentRef.setInput('titulo', 'Ventas de los últimos 12 meses');
    fixture.componentRef.setInput('agrupacion', 'mes');
    fixture.componentRef.setInput('puntos', [
      { fecha: '2025-07', importe: '25.50' },
      { fecha: '2025-08', importe: '0.00' },
    ]);
    fixture.detectChanges();
    const tiempos = [...(fixture.nativeElement as HTMLElement).querySelectorAll('time')];

    expect(tiempos.map((tiempo) => tiempo.getAttribute('datetime'))).toEqual(['2025-07', '2025-08']);
    expect(tiempos[0].textContent?.trim()).toBe('jul 2025');
    expect(tiempos[1].textContent?.trim()).toBe('ago 2025');
  });

  it('sin agrupación sigue etiquetando por día', () => {
    const fixture = TestBed.createComponent(GraficaSerieComponent);
    fixture.componentRef.setInput('titulo', 'Ventas por día');
    fixture.componentRef.setInput('puntos', [{ fecha: '2026-06-11', importe: '100.00' }]);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('time')?.textContent).toContain('11/06/2026');
  });
});
