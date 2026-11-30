import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';

import { SidebarComponent } from './sidebar.component';

describe('SidebarComponent con la marca Nianva POS', () => {
  let fixture: ComponentFixture<SidebarComponent>;
  let el: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [SidebarComponent],
      providers: [provideRouter([])],
    });
    fixture = TestBed.createComponent(SidebarComponent);
    fixture.detectChanges();
    el = fixture.nativeElement as HTMLElement;
  });

  it('expandida muestra el logo decorativo y el nombre', () => {
    expect(el.querySelector('.sidebar__brand')?.textContent).toContain('Nianva POS');
    expect(el.querySelector('img')?.getAttribute('alt')).toBe('');
  });

  it('colapsada deja solo el logo con texto alternativo', () => {
    fixture.componentInstance.toggleCollapsed();
    fixture.detectChanges();

    expect(el.querySelector('.sidebar__brand')).toBeNull();
    expect(el.querySelector('img')?.getAttribute('alt')).toBe('Nianva POS');
  });
});
