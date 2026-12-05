import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { KpiComponent } from './kpi.component';

// UI-22 (UI19-I5): el menú «⋮» de un indicador se proyecta en la fila de la etiqueta, sin estilos
// propios en la pantalla que lo usa (UI-16).
@Component({
  standalone: true,
  imports: [KpiComponent],
  template: `
    <ui-kpi etiqueta="Ventas de hoy" valor="10" formato="dinero">
      <button uiKpiAcciones type="button" aria-label="Acciones de Ventas de hoy">⋮</button>
    </ui-kpi>
  `,
})
class AnfitrionKpiConAcciones {}

describe('acciones de un indicador', () => {
  it('pone las acciones proyectadas junto a la etiqueta', () => {
    TestBed.configureTestingModule({ imports: [AnfitrionKpiConAcciones] });
    const fixture = TestBed.createComponent(AnfitrionKpiConAcciones);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    const encabezado = el.querySelector('.ui-kpi__encabezado');
    expect(encabezado?.querySelector('.ui-kpi__etiqueta')?.textContent).toContain('Ventas de hoy');
    expect(encabezado?.querySelector('button[aria-label="Acciones de Ventas de hoy"]')).not.toBeNull();
  });

  it('sin acciones, la etiqueta queda sola en su fila', () => {
    TestBed.configureTestingModule({ imports: [KpiComponent] });
    const fixture = TestBed.createComponent(KpiComponent);
    fixture.componentRef.setInput('etiqueta', 'Stock bajo');
    fixture.detectChanges();
    const encabezado = (fixture.nativeElement as HTMLElement).querySelector('.ui-kpi__encabezado');

    expect(encabezado?.children).toHaveLength(1);
  });
});
