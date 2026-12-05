import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideRouter } from '@angular/router';
import { PantallaService } from '@nianva/ui-layout';
import { beforeEach, describe, expect, it } from 'vitest';

import { AuthService } from '../../auth/auth.service';
import { AuthStateService } from '../../auth/auth-state.service';
import { BloqueoSesionAccionService } from '../../auth/bloqueo-sesion-accion.service';
import { ShellLayoutComponent } from './shell-layout.component';

describe('barra superior del shell administrativo', () => {
  const angosta = signal(false);

  beforeEach(() => {
    angosta.set(false);
    TestBed.configureTestingModule({
      imports: [ShellLayoutComponent],
      providers: [
        provideRouter([]),
        provideAnimationsAsync(),
        { provide: PantallaService, useValue: { angosta } },
        { provide: AuthService, useValue: {} },
        { provide: AuthStateService, useValue: { usuario: signal({ nombre: 'Ana', apellido: null }) } },
        { provide: BloqueoSesionAccionService, useValue: {} },
      ],
    });
  });

  function montar() {
    const fixture = TestBed.createComponent(ShellLayoutComponent);
    fixture.detectChanges();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  it('proyecta las migas, el espacio vacío y las acciones en ese orden', () => {
    const { el } = montar();
    const zonas = Array.from(el.querySelector('.ui-shell__encabezado')?.children ?? []);

    expect(zonas.map(({ className }) => className)).toEqual([
      'ui-shell__ubicacion', 'ui-shell__buscador', 'ui-shell__acciones',
    ]);
    expect(zonas[0].querySelector('nucleo-breadcrumb')).not.toBeNull();
    expect(zonas[1].textContent?.trim()).toBe('');
    expect(zonas[1].childElementCount).toBe(0);
    expect(zonas[2].querySelector('nucleo-avisos-licencia')).toBeNull();
    expect(zonas[2].querySelector('nucleo-menu-usuario')).not.toBeNull();
    expect(el.querySelector('.ui-shell__encabezado input, [role="search"], .pi-bell')).toBeNull();
  });

  it('recorta las migas en angosta y permite operar el menú de usuario con teclado', async () => {
    angosta.set(true);
    const { fixture, el } = montar();
    expect(el.querySelector('nucleo-breadcrumb .ui-migas--una-linea')).not.toBeNull();
    const boton = el.querySelector<HTMLButtonElement>('.ui-shell__acciones button[aria-haspopup="menu"]');
    if (!boton) throw new Error('Falta el botón del menú de usuario');

    boton.focus();
    boton.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', keyCode: 13, bubbles: true }));
    // jsdom no dispara el click nativo que produce Enter sobre un botón.
    boton.dispatchEvent(new MouseEvent('click', { detail: 0, bubbles: true }));
    fixture.detectChanges();
    await fixture.whenStable();

    const panel = document.querySelector<HTMLElement>('.cdk-overlay-container [role="menu"]');
    expect(panel).not.toBeNull();
    expect(boton.getAttribute('aria-expanded')).toBe('true');
    panel?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true }));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(boton.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(boton);
  });

  it('proyecta los avisos de licencia entre el encabezado y el contenido', () => {
    const { el } = montar();
    const aviso = el.querySelector('nucleo-avisos-licencia');
    expect(aviso).not.toBeNull();
    expect(aviso?.closest('.ui-shell__encabezado')).toBeNull();
    expect(aviso?.parentElement?.previousElementSibling?.matches('.ui-shell__encabezado')).toBe(true);
    expect(aviso?.parentElement?.nextElementSibling?.matches('.ui-shell__contenido')).toBe(true);
  });
});
