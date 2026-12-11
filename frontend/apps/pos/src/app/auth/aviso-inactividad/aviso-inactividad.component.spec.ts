import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { describe, expect, it, vi } from 'vitest';

import { AvisoInactividadService } from '../aviso-inactividad.service';
import { AvisoInactividadComponent } from './aviso-inactividad.component';

/** D29: el aviso muestra la cuenta regresiva y «Seguir trabajando» renueva. */
describe('AvisoInactividadComponent', () => {
  function crear(visible: boolean) {
    const aviso = { visible: signal(visible), segundosRestantes: signal(45), seguirTrabajando: vi.fn() };
    TestBed.configureTestingModule({
      imports: [AvisoInactividadComponent],
      providers: [provideAnimationsAsync(), { provide: AvisoInactividadService, useValue: aviso }],
    });
    const fixture = TestBed.createComponent(AvisoInactividadComponent);
    fixture.detectChanges();
    return { aviso, fixture };
  }

  it('sin aviso no pinta nada', () => {
    crear(false);

    expect(document.body.textContent).not.toContain('Seguir trabajando');
  });

  it('el botón responde en la segunda aparición del aviso', async () => {
    const { aviso, fixture } = crear(false);

    aviso.visible.set(true);
    fixture.detectChanges();
    await fixture.whenStable();
    const primero = Array.from(document.body.querySelectorAll('button')).find((b) => b.textContent?.trim() === 'Seguir trabajando');
    primero?.click();
    expect(aviso.seguirTrabajando).toHaveBeenCalledOnce();

    aviso.visible.set(false);
    fixture.detectChanges();
    await new Promise((resolver) => setTimeout(resolver, 300));
    aviso.seguirTrabajando.mockClear();
    aviso.visible.set(true);
    fixture.detectChanges();
    await fixture.whenStable();
    const dialogo = document.querySelector('[role="dialog"]');
    const segundo = dialogo ? Array.from(dialogo.querySelectorAll('button')).find((b) => b.textContent?.trim() === 'Seguir trabajando') : undefined;
    segundo?.click();
    expect(aviso.seguirTrabajando).toHaveBeenCalledOnce();
  });

  it('muestra la cuenta regresiva y renueva con «Seguir trabajando»', () => {
    const { aviso, fixture } = crear(true);

    // ui-modal pinta su contenido en una capa fuera del fixture.
    expect(document.body.textContent).toContain('0:45');
    aviso.segundosRestantes.set(9);
    fixture.detectChanges();
    expect(document.body.textContent).toContain('0:09');

    const boton = Array.from(document.body.querySelectorAll('button')).find((b) => b.textContent?.trim() === 'Seguir trabajando');
    boton?.click();
    expect(aviso.seguirTrabajando).toHaveBeenCalledOnce();
  });
});
