import { TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { describe, expect, it } from 'vitest';

import { RecordTabsComponent } from './record-tabs.component';

describe('RecordTabsComponent · tabInicial', () => {
  it('abre la segunda pestana con tabInicial=1', async () => {
    await TestBed.configureTestingModule({
      imports: [RecordTabsComponent],
      providers: [provideAnimationsAsync()],
    }).compileComponents();

    const fixture = TestBed.createComponent(RecordTabsComponent);
    fixture.componentRef.setInput('tabs', [{ label: 'General' }, { label: 'Auditoría' }]);
    fixture.componentRef.setInput('tabInicial', 1);
    fixture.detectChanges();

    expect((fixture.componentInstance as unknown as { activa: () => number }).activa()).toBe(1);
  });

  it('con una sola pestaña e iniciarCerrada no la muestra abierta', async () => {
    await TestBed.configureTestingModule({
      imports: [RecordTabsComponent],
      providers: [provideAnimationsAsync()],
    }).compileComponents();

    const fixture = TestBed.createComponent(RecordTabsComponent);
    fixture.componentRef.setInput('tabs', [{ label: 'Auditoría' }]);
    fixture.componentRef.setInput('iniciarCerrada', true);
    fixture.detectChanges();

    expect((fixture.componentInstance as unknown as { activa: () => number }).activa()).toBe(-1);
  });
});
