import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { FilterBarComponent } from './filter-bar.component';

@Component({
  standalone: true,
  imports: [FilterBarComponent],
  template: `<ui-filter-bar [secundarios]="1"><input secundario [value]="valor()" (input)="valor.set($any($event.target).value)" /></ui-filter-bar>`,
})
class AnfitrionComponent {
  readonly valor = signal('');
}

describe('FilterBarComponent panel de mas filtros', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [AnfitrionComponent] });
  });

  it('conserva los valores al cerrarse', () => {
    const fixture = TestBed.createComponent(AnfitrionComponent);
    fixture.detectChanges();
    const toggle = fixture.nativeElement.querySelector('.ui-filter-bar__toggle') as HTMLButtonElement;
    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;

    toggle.click();
    fixture.detectChanges();
    input.value = 'Bebidas';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    toggle.click();
    fixture.detectChanges();

    expect(fixture.componentInstance.valor()).toBe('Bebidas');
    expect((fixture.nativeElement.querySelector('input') as HTMLInputElement).value).toBe('Bebidas');
  });
});
