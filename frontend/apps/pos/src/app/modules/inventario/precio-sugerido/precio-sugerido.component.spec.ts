import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { ParametrosPrecio, ParametrosPrecioService } from './parametros-precio.service';
import { PrecioSugeridoComponent } from './precio-sugerido.component';

// D18: el aviso informa el precio sugerido y el precio bajo el costo; nunca bloquea.

describe('PrecioSugeridoComponent', () => {
  function crear(parametros: ParametrosPrecio, entradas: { costo: number | null; precio: number | null; exento?: boolean }) {
    TestBed.configureTestingModule({
      imports: [PrecioSugeridoComponent],
      providers: [{ provide: ParametrosPrecioService, useValue: { parametros: signal(parametros) } }],
    });
    const fixture = TestBed.createComponent(PrecioSugeridoComponent);
    fixture.componentRef.setInput('costo', entradas.costo);
    fixture.componentRef.setInput('precio', entradas.precio);
    fixture.componentRef.setInput('exento', entradas.exento ?? false);
    fixture.detectChanges();

    return fixture.nativeElement as HTMLElement;
  }

  it('sugiere el precio con el margen y el IVA del negocio', () => {
    const el = crear({ margen: '35.00', tasaIva: '16.0000' }, { costo: 65, precio: 120 });

    expect(el.textContent).toContain('Precio sugerido: $116.00 para un margen de 35.00 %');
    expect(el.textContent).not.toContain('por debajo del costo');
  });

  it('avisa del precio bajo el costo aunque el margen esté apagado', () => {
    const el = crear({ margen: null, tasaIva: '16.0000' }, { costo: 50, precio: 50 });

    expect(el.textContent).not.toContain('Precio sugerido');
    expect(el.querySelector('ui-alert[tono="advertencia"]')?.textContent).toContain('El precio sin IVA queda por debajo del costo.');
  });

  it('sin costo ni margen no muestra nada', () => {
    const el = crear({ margen: null, tasaIva: '16.0000' }, { costo: null, precio: 10 });

    expect(el.querySelectorAll('ui-alert')).toHaveLength(0);
  });
});
