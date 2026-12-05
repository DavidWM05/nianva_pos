import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { KpiComponent } from './kpi.component';

describe('comparación y minigráfica de indicadores', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [KpiComponent] });
  });

  function montar() {
    const fixture = TestBed.createComponent(KpiComponent);
    fixture.componentRef.setInput('etiqueta', 'Ventas');
    fixture.componentRef.setInput('valor', 14);
    fixture.componentRef.setInput('formato', 'dinero');
    function cambiar(nombre: string, valor: unknown) {
      fixture.componentRef.setInput(nombre, valor);
      fixture.detectChanges();
    }
    return { cambiar, el: fixture.nativeElement as HTMLElement };
  }

  it.each([
    { variacion: 12, subirEsBueno: true, texto: '+12 %', flecha: 'up', tono: 'exito' },
    { variacion: 12, subirEsBueno: false, texto: '+12 %', flecha: 'up', tono: 'peligro' },
    { variacion: -3, subirEsBueno: true, texto: '−3 %', flecha: 'down', tono: 'peligro' },
    { variacion: -3, subirEsBueno: false, texto: '−3 %', flecha: 'down', tono: 'exito' },
    { variacion: 0, subirEsBueno: true, texto: 'sin cambio', flecha: 'minus', tono: 'neutro' },
  ])('muestra $texto para $variacion con subirEsBueno=$subirEsBueno', ({ variacion, subirEsBueno, texto, flecha, tono }) => {
    const { cambiar, el } = montar();
    cambiar('comparacion', { variacion, subirEsBueno, etiqueta: 'vs. martes 1 dic' });

    const comparacion = el.querySelector('.ui-kpi__comparacion');
    expect(comparacion?.textContent).toContain(texto);
    expect(comparacion?.textContent).toContain('vs. martes 1 dic');
    expect(comparacion?.classList).toContain('ui-kpi__variacion--' + tono);
    const icono = flecha === 'minus' ? 'pi-minus' : 'pi-arrow-' + flecha;
    expect(comparacion?.querySelector('.' + icono)).toBeTruthy();
  });

  it('omite el porcentaje con base cero aunque el consumidor anterior pasara variación', () => {
    const { cambiar, el } = montar();
    cambiar('variacion', 12);
    expect(el.querySelector('.ui-kpi__variacion')?.textContent).toContain('+12%');

    cambiar('comparacion', { variacion: null, subirEsBueno: true, etiqueta: 'vs. 1–5 nov' });
    expect(el.querySelector('.ui-kpi__variacion')).toBeNull();
    expect(el.textContent).not.toContain('%');
  });

  it('permite ocultar la comparación opcional', () => {
    const { cambiar, el } = montar();
    cambiar('comparacion', { variacion: 12, subirEsBueno: true, etiqueta: 'vs. 1–5 nov' });
    expect(el.querySelector('.ui-kpi__comparacion')).not.toBeNull();

    cambiar('comparacion', null);
    expect(el.querySelector('.ui-kpi__comparacion')).toBeNull();
  });

  it('solo dibuja la serie si hay puntos, incluidos puntos con valor cero', () => {
    const { cambiar, el } = montar();
    cambiar('serie', [0, 0, 0]);
    expect(el.querySelector('svg polyline')).not.toBeNull();

    cambiar('serie', []);
    expect(el.querySelector('svg')).toBeNull();
    cambiar('serie', null);
    expect(el.querySelector('svg')).toBeNull();
  });

  it('ofrece texto alternativo con el rango en el formato del indicador', () => {
    const { cambiar, el } = montar();
    cambiar('serie', [14, 2.5, 30.25]);
    expect(el.querySelector('svg[role="img"]')?.getAttribute('aria-label')).toBe('Rango: $2.50 a $30.25');
  });

  it.each([[12, '+12 %'], [-3, '−3 %'], [0.4, 'sin cambio']])(
    'presenta la comparación %s como %s con signo solo si el entero es distinto de cero',
    (variacion, texto) => {
      const { cambiar, el } = montar();
      cambiar('comparacion', { variacion, subirEsBueno: true, etiqueta: 'vs. 1–5 nov' });
      const comparacion = el.querySelector('.ui-kpi__comparacion span');

      expect(comparacion?.textContent?.trim()).toBe(texto);
      if (variacion === 0.4) {
        expect(el.querySelector('.ui-kpi__comparacion')?.classList).toContain('ui-kpi__variacion--neutro');
      }
    },
  );
});
