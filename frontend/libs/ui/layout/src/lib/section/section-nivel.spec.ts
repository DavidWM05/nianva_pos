import { TestBed } from '@angular/core/testing';
import { expect, it } from 'vitest';

import { SectionComponent } from './section.component';

it('mantiene h2 por defecto y permite h3 como nivel explícito', () => {
  TestBed.configureTestingModule({ imports: [SectionComponent] });
  const fixture = TestBed.createComponent(SectionComponent);
  fixture.componentRef.setInput('titulo', 'Ventas');
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  expect(el.querySelector('h2')?.textContent).toBe('Ventas');

  fixture.componentRef.setInput('nivel', 3);
  fixture.detectChanges();
  expect(el.querySelector('h3')?.textContent).toBe('Ventas');
  expect(el.querySelector('h2')).toBeNull();
});
