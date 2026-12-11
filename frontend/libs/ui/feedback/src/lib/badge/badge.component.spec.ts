import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { BadgeComponent } from './badge.component';

function render(entidad: string, estado: string): HTMLElement {
  const fixture = TestBed.createComponent(BadgeComponent);
  fixture.componentRef.setInput('entidad', entidad);
  fixture.componentRef.setInput('estado', estado);
  fixture.detectChanges();

  return fixture.nativeElement as HTMLElement;
}

describe('BadgeComponent', () => {
  it('pinta la etiqueta y el tono del registro', () => {
    const badge = render('venta', 'anulada').querySelector('.ui-badge');

    expect(badge?.textContent?.trim()).toBe('Anulada');
    expect(badge?.classList).toContain('ui-badge--peligro');
    expect(badge?.querySelector('.ui-badge__punto')).not.toBeNull();
  });

  it('pinta el punto con etiqueta informativa aunque no haya icono', () => {
    const fixture = TestBed.createComponent(BadgeComponent);
    fixture.componentRef.setInput('etiquetaInformativa', 'Informativo');
    fixture.detectChanges();
    const badge = (fixture.nativeElement as HTMLElement).querySelector('.ui-badge');
    expect(badge?.querySelector('.ui-badge__punto')).not.toBeNull();
    expect(badge?.textContent?.trim()).toBe('Informativo');
  });

  it('pinta el punto en un estado sin icono', () => {
    const badge = render('venta', 'sin_icono').querySelector('.ui-badge');
    expect(badge?.querySelector('.ui-badge__punto')).not.toBeNull();
    expect(badge?.textContent?.trim()).toBe('sin_icono');
  });

  it('el estado normal de la entidad no pinta badge', () => {
    expect(render('venta', 'completada').querySelector('.ui-badge')).toBeNull();
  });

  it('un estado desconocido se muestra tal cual en tono neutro', () => {
    const badge = render('venta', 'reembolsada').querySelector('.ui-badge');

    expect(badge?.textContent?.trim()).toBe('reembolsada');
    expect(badge?.classList).toContain('ui-badge--neutro');
  });
});
