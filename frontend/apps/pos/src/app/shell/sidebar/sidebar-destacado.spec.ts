import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Sesion, SesionActualService } from '@nianva/domain-sesion';
import { describe, expect, it, vi } from 'vitest';

import basico from '@nianva/domain-sesion/fixtures/basico.json';
import { SidebarComponent } from './sidebar.component';

function render(ajustes: { permisos?: string[]; features?: string[]; soloVenta?: boolean } = {}): HTMLElement {
  TestBed.configureTestingModule({
    imports: [SidebarComponent],
    providers: [provideRouter([])],
  });

  const datos = structuredClone(basico.data);
  if (ajustes.permisos) datos.permisos = ajustes.permisos;
  if (ajustes.features) datos.plan.features = ajustes.features;

  const sesion = TestBed.inject(SesionActualService);
  sesion.establecer({
    ...datos,
    licencia: datos.licencia as Sesion['licencia'],
  } as Sesion);
  if (ajustes.soloVenta) {
    vi.spyOn(sesion, 'visible').mockImplementation((permiso, _modulo, feature) => permiso === 'ventas.crear' && feature === 'tpv');
  }

  const fixture = TestBed.createComponent(SidebarComponent);
  fixture.detectChanges();

  return fixture.nativeElement as HTMLElement;
}

describe('SidebarComponent: entrada destacada y demo', () => {
  it('muestra Venta debajo de Inicio y no dentro de su grupo', () => {
    const el = render();
    const inicio = el.querySelector('.sidebar__nav--inicio');
    const enlaces = Array.from(inicio?.querySelectorAll<HTMLAnchorElement>('.sidebar__link') ?? []);

    expect(enlaces.map((enlace) => enlace.textContent?.trim())).toEqual(['Inicio', 'Venta']);
    expect(enlaces[1]?.getAttribute('href')).toBe('/tpv/venta');
    expect(
      Array.from(el.querySelectorAll<HTMLAnchorElement>('.sidebar__grupo a')).some(
        (enlace) => enlace.getAttribute('href') === '/tpv/venta',
      ),
    ).toBe(false);
  });

  it('oculta Venta sin permiso ventas.crear', () => {
    const el = render({ permisos: basico.data.permisos.filter((permiso) => permiso !== 'ventas.crear') });

    expect(Array.from(el.querySelectorAll<HTMLAnchorElement>('a')).some((enlace) => enlace.getAttribute('href') === '/tpv/venta')).toBe(false);
  });

  it('oculta Venta sin concesión tpv', () => {
    const el = render({ features: basico.data.plan.features.filter((feature) => feature !== 'tpv') });

    expect(Array.from(el.querySelectorAll<HTMLAnchorElement>('a')).some((enlace) => enlace.getAttribute('href') === '/tpv/venta')).toBe(false);
  });

  it('no muestra encabezados de grupos que quedan vacíos', () => {
    const el = render({ soloVenta: true });

    expect(el.querySelectorAll('.sidebar__grupo-header')).toHaveLength(0);
    expect(Array.from(el.querySelectorAll<HTMLAnchorElement>('a')).some((enlace) => enlace.getAttribute('href') === '/tpv/venta')).toBe(true);
  });

  it('no muestra el enlace de la demo', () => {
    const el = render();

    expect(el.querySelector('.sidebar__nav--demo')).toBeNull();
    expect(el.textContent).not.toContain('Demo: vista de registro');
  });
});
