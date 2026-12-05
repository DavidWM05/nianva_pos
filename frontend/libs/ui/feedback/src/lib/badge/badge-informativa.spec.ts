import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { BadgeComponent } from './badge.component';

// UI19-H5-7: la insignia informativa (por ejemplo, el origen de un valor del configurador del
// TPV) no sale del registro de estados: pinta su etiqueta en tono neutro y sin icono.
describe('BadgeComponent informativa', () => {
  it('pinta la etiqueta informativa en tono neutro y sin icono', () => {
    const fixture = TestBed.createComponent(BadgeComponent);
    fixture.componentRef.setInput('etiquetaInformativa', 'Origen: Giro');
    fixture.detectChanges();

    const badge = (fixture.nativeElement as HTMLElement).querySelector('.ui-badge');
    expect(badge?.textContent?.trim()).toBe('Origen: Giro');
    expect(badge?.classList).toContain('ui-badge--neutro');
    expect(badge?.querySelector('i')).toBeNull();
  });

  it('sin entidad ni etiqueta informativa no pinta nada', () => {
    const fixture = TestBed.createComponent(BadgeComponent);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('.ui-badge')).toBeNull();
  });
});
