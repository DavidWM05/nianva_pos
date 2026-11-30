import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { KpiComponent } from './kpi.component';

describe('KpiComponent: unidad singular y plural', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [KpiComponent] }).compileComponents();
  });

  function render(valor: number): string {
    const fixture = TestBed.createComponent(KpiComponent);
    fixture.componentRef.setInput('etiqueta', 'Tickets de hoy');
    fixture.componentRef.setInput('valor', valor);
    fixture.componentRef.setInput('formato', 'cantidad');
    fixture.componentRef.setInput('unidad', 'ticket');
    fixture.componentRef.setInput('unidadPlural', 'tickets');
    fixture.detectChanges();

    return fixture.nativeElement.querySelector('.ui-kpi__valor')?.textContent?.trim() ?? '';
  }

  it('usa singular con 1 y plural con 0 o más de 1', () => {
    expect(render(1)).toBe('1 ticket');
    expect(render(0)).toBe('0 tickets');
    expect(render(5)).toBe('5 tickets');
  });
});
