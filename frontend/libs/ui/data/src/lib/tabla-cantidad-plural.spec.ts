import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { PantallaService } from '@nianva/ui-layout';
import { describe, expect, it } from 'vitest';

import { ColumnaListado } from './listado.types';
import { TablaComponent } from './tabla.component';

interface Fila {
  nombre: string;
  piezas: number;
}

const columnas: ColumnaListado<Fila>[] = [
  { tipo: 'principal', campo: 'nombre', encabezado: 'Producto' },
  { tipo: 'cantidad', campo: 'piezas', encabezado: 'Piezas', unidad: 'pieza', unidadPlural: 'piezas' },
];

describe('TablaComponent: plural de cantidad', () => {
  function crear(angosta: boolean): HTMLElement {
    TestBed.configureTestingModule({
      providers: [{ provide: PantallaService, useValue: { angosta: signal(angosta) } }],
    });
    const fixture = TestBed.createComponent(TablaComponent<Fila>);
    fixture.componentRef.setInput('columnas', columnas);
    fixture.componentRef.setInput('filas', [
      { nombre: 'Tornillo', piezas: 1 },
      { nombre: 'Tuerca', piezas: 2 },
    ]);
    fixture.componentRef.setInput('totales', { piezas: 3 });
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  function textos(el: HTMLElement, selector: string): (string | undefined)[] {
    return [...el.querySelectorAll(selector)].map((celda) => celda.textContent?.trim());
  }

  it('muestra el singular, el plural y el total plural en la tabla', () => {
    const el = crear(false);
    expect(textos(el, 'tbody .ui-tabla__numero, tfoot .ui-tabla__numero')).toEqual([
      '1 pieza', '2 piezas', '3 piezas',
    ]);
  });

  it('muestra el singular, el plural y el total plural en las tarjetas', () => {
    const el = crear(true);
    expect(textos(el, '.ui-tabla__tarjeta .ui-tabla__numero, .ui-tabla__total-tarjeta .ui-tabla__numero')).toEqual([
      '1 pieza', '2 piezas', '3 piezas',
    ]);
  });
});
