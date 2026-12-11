import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { BadgeComponent } from './badge.component';

describe('BadgeComponent corte de etiqueta', () => {
  it('envuelve la etiqueta en un texto que puede ocupar varias lineas', () => {
    const fixture = TestBed.createComponent(BadgeComponent);
    fixture.componentRef.setInput('etiquetaInformativa', 'Etiqueta informativa con un texto largo para comprobar el corte');
    fixture.detectChanges();
    const texto = fixture.nativeElement.querySelector('.ui-badge__texto') as HTMLElement | null;

    expect(texto).not.toBeNull();
    expect(texto?.textContent?.trim()).toBe('Etiqueta informativa con un texto largo para comprobar el corte');
    expect(fixture.nativeElement.querySelector('.ui-badge__punto')).not.toBeNull();
  });
});
