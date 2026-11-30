import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AuthStateService } from '../../auth-state.service';
import { AuthService } from '../../auth.service';
import { LoginComponent } from './login.component';

describe('LoginComponent con la marca Nianva POS', () => {
  let el: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [provideRouter([]), AuthStateService, { provide: AuthService, useValue: { login: vi.fn() } }],
    });
    const fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();
    el = fixture.nativeElement as HTMLElement;
  });

  it('muestra el logo y el nombre del producto', () => {
    expect(el.querySelector('img')?.getAttribute('alt')).toBe('');
    expect(el.querySelector('h1')?.textContent).toContain('Nianva POS');
  });
});
