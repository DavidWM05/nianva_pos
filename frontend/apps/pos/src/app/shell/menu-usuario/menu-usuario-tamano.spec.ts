import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AuthService } from '../../auth/auth.service';
import { AuthStateService } from '../../auth/auth-state.service';
import { TemaService } from '../../core/tema.service';
import { TamanoTexto, TamanoTextoService } from '../../core/tamano-texto.service';
import { MenuUsuarioComponent } from './menu-usuario.component';

describe('MenuUsuarioComponent: tamaño de texto', () => {
  let fixture: ComponentFixture<MenuUsuarioComponent>;
  let tamanoTexto: { preferenciaActual: ReturnType<typeof signal<TamanoTexto>>; establecer: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    const preferencia = signal<TamanoTexto>('normal');
    tamanoTexto = {
      preferenciaActual: preferencia,
      establecer: vi.fn((valor: TamanoTexto) => preferencia.set(valor)),
    };

    await TestBed.configureTestingModule({
      imports: [MenuUsuarioComponent],
      providers: [
        provideRouter([]),
        provideAnimationsAsync(),
        { provide: TemaService, useValue: { preferenciaActual: signal('claro'), establecer: vi.fn() } },
        { provide: TamanoTextoService, useValue: tamanoTexto },
        { provide: AuthService, useValue: { logout: vi.fn() } },
        { provide: AuthStateService, useValue: { usuario: signal({ nombre: 'Vendedor', apellido: null }), clear: vi.fn() } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MenuUsuarioComponent);
    fixture.detectChanges();
  });

  async function abrir(): Promise<HTMLElement> {
    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('button[aria-haspopup="menu"]')?.click();
    fixture.detectChanges();
    await fixture.whenStable();

    return document.querySelector<HTMLElement>('.cdk-overlay-container [role="menu"]') as HTMLElement;
  }

  it('ofrece las tres opciones y marca la elegida', async () => {
    const panel = await abrir();
    const grupo = panel.querySelector('[role="group"][aria-label="Tamaño de texto"]') as HTMLElement;
    const radios = [...grupo.querySelectorAll<HTMLElement>('[role="menuitemradio"]')];

    expect(radios.map((radio) => radio.textContent?.trim())).toEqual(['Texto normal', 'Texto grande', 'Texto muy grande']);
    expect(radios.map((radio) => radio.getAttribute('aria-checked'))).toEqual(['true', 'false', 'false']);

    radios[1].click();
    fixture.detectChanges();
    expect(tamanoTexto.establecer).toHaveBeenCalledWith('grande');
  });
});
