import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideRouter } from '@angular/router';
import { describe, expect, it, vi } from 'vitest';

import { AuthService } from '../../auth/auth.service';
import { AuthStateService } from '../../auth/auth-state.service';
import { MenuUsuarioComponent } from './menu-usuario.component';

// UI-22 (UI19-I2): un nombre largo no empuja la barra superior; el botón lo recorta y el nombre
// accesible lo conserva completo.
function montar(nombre: string, apellido: string | null) {
  TestBed.configureTestingModule({
    imports: [MenuUsuarioComponent],
    providers: [
      provideRouter([]),
      provideAnimationsAsync(),
      { provide: AuthService, useValue: { logout: vi.fn() } },
      { provide: AuthStateService, useValue: { usuario: signal({ nombre, apellido }), clear: vi.fn() } },
    ],
  });
  const fixture = TestBed.createComponent(MenuUsuarioComponent);
  fixture.detectChanges();
  return (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('button[aria-haspopup="menu"]');
}

describe('nombre del usuario en la barra superior', () => {
  it('recorta un nombre largo en el botón y lo deja completo en el nombre accesible', () => {
    const boton = montar('María Guadalupe', 'Hernández Villaseñor');

    expect(boton?.textContent?.trim()).toBe('María Guadalupe Her…');
    expect(boton?.getAttribute('aria-label')).toBe('Menú de usuario: María Guadalupe Hernández Villaseñor');
  });

  it('deja un nombre corto como está', () => {
    expect(montar('Ana', 'López')?.textContent?.trim()).toBe('Ana López');
  });
});
