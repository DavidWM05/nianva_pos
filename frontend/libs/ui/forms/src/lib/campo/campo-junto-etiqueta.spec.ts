import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { CampoComponent } from './campo.component';

// UI19-H5-7: ui-campo admite contenido junto a la etiqueta (la insignia de origen del
// configurador del TPV) y, con enlazarSinNgControl, enlaza etiqueta y control aunque el control
// no use formularios de Angular (un select nativo con su propio evento de cambio).
@Component({
  standalone: true,
  imports: [CampoComponent],
  template: `
    <ui-campo #enlazado etiqueta="Agregar herramienta" [enlazarSinNgControl]="true">
      <span class="origen" juntoEtiqueta>Origen: Giro</span>
      <select class="enlazado" [id]="enlazado.controlId() ?? ''"></select>
    </ui-campo>

    <ui-campo #suelto etiqueta="Sin enlace">
      <select class="suelto" [id]="suelto.controlId() ?? ''"></select>
    </ui-campo>
  `,
})
class AnfitrionComponent {}

describe('CampoComponent: junto a la etiqueta y enlace sin NgControl', () => {
  let raiz: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [AnfitrionComponent] }).compileComponents();
    const fixture = TestBed.createComponent(AnfitrionComponent);
    fixture.detectChanges();
    fixture.detectChanges();
    raiz = fixture.nativeElement as HTMLElement;
  });

  it('proyecta el contenido juntoEtiqueta en el encabezado, al lado de la etiqueta', () => {
    const encabezado = raiz.querySelector('ui-campo .ui-campo__encabezado');
    expect(encabezado?.querySelector('label')?.textContent?.trim()).toBe('Agregar herramienta');
    expect(encabezado?.querySelector('.origen')?.textContent).toBe('Origen: Giro');
  });

  it('con enlazarSinNgControl la etiqueta apunta al control; sin la opción no hay id', () => {
    const enlazado = raiz.querySelector<HTMLSelectElement>('select.enlazado');
    const etiqueta = enlazado?.closest('ui-campo')?.querySelector('label');
    expect(enlazado?.id).toMatch(/^ui-campo-/);
    expect(etiqueta?.getAttribute('for')).toBe(enlazado?.id);

    expect(raiz.querySelector<HTMLSelectElement>('select.suelto')?.id).toBe('');
  });
});
