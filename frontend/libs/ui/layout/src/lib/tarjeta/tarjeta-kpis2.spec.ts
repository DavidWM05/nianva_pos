import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { TarjetasComponent } from './tarjeta.component';

describe('TarjetasComponent kpis-2', () => {
  it('aplica la clase de dos columnas', () => {
    const fixture = TestBed.createComponent(TarjetasComponent);
    fixture.componentRef.setInput('disposicion', 'kpis-2');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).classList.contains('ui-tarjetas--kpis-2')).toBe(true);
  });
});
