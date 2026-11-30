import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { PantallaService } from '../shell/pantalla.service';
import { FilaTotales, TotalesComponent } from './totales.component';

@Component({
  standalone: true,
  imports: [TotalesComponent],
  template: `
    <ui-totales [filas]="filas" [total]="1392" [cargando]="cargando()" [editable]="true">
      <div editable>
        <label for="descuento-global">Descuento global</label>
        <input id="descuento-global" type="number" />
      </div>
    </ui-totales>
  `,
})
class AnfitrionComponent {
  readonly filas: FilaTotales[] = [
    { etiqueta: 'Subtotal', valor: 1200 },
    { etiqueta: 'Impuestos', valor: 192 },
  ];
  readonly cargando = signal(false);
}

describe('TotalesComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [AnfitrionComponent] }).compileComponents();
  });

  it('pinta filas con dinero, el hueco editable y el total destacado', () => {
    const fixture = TestBed.createComponent(AnfitrionComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('.ui-totales')?.getAttribute('aria-label')).toBe('Totales');
    expect(el.textContent).toContain('Subtotal');
    expect(el.textContent).toContain('$1,200.00');
    expect(el.textContent).toContain('Impuestos');
    expect(el.textContent).toContain('$192.00');
    expect(el.querySelector('.ui-totales__fila--editable')?.textContent).toContain('Descuento global');
    expect(el.querySelector('.ui-totales__total')?.textContent?.trim()).toBe('$1,392.00');
  });

  it('cargando muestra skeletons y no las filas', () => {
    const fixture = TestBed.createComponent(AnfitrionComponent);
    fixture.componentInstance.cargando.set(true);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelectorAll('ui-skeleton').length).toBe(3);
    expect(el.querySelector('.ui-totales__filas')).toBeNull();
  });


  it('angosto: no se alinea a la derecha', () => {
    TestBed.overrideProvider(PantallaService, {
      useValue: { angosta: signal(true), desdeLg: signal(false) },
    });
    const fixture = TestBed.createComponent(AnfitrionComponent);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('ui-totales')?.classList).not.toContain(
      'ui-totales--derecha',
    );
  });

  it('desde lg se alinea a la derecha', () => {
    TestBed.overrideProvider(PantallaService, {
      useValue: { angosta: signal(false), desdeLg: signal(true) },
    });
    const fixture = TestBed.createComponent(AnfitrionComponent);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('ui-totales')?.classList).toContain(
      'ui-totales--derecha',
    );
  });
});
