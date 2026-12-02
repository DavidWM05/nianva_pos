import { TestBed } from '@angular/core/testing';
import { Sesion, SesionActualService } from '@nianva/domain-sesion';
import { afterEach, expect, it } from 'vitest';

import { PaletaTenantService } from './paleta-tenant.service';

afterEach(() => document.documentElement.removeAttribute('data-nv-paleta'));

it('cambia la paleta con la sesión y vuelve a Nianva al cerrarla', () => {
  const html = document.documentElement;
  const sesion = TestBed.inject(SesionActualService);
  TestBed.inject(PaletaTenantService);
  sesion.establecer({ usuario: { tenant_id: 1 }, paleta: 'oceano' } as unknown as Sesion);
  TestBed.tick();
  expect(html.getAttribute('data-nv-paleta')).toBe('oceano');

  sesion.establecer({ usuario: { tenant_id: 2 }, paleta: 'grafito' } as unknown as Sesion);
  TestBed.tick();
  expect(html.getAttribute('data-nv-paleta')).toBe('grafito');

  sesion.limpiar();
  TestBed.tick();
  expect(html.hasAttribute('data-nv-paleta')).toBe(false);
});
