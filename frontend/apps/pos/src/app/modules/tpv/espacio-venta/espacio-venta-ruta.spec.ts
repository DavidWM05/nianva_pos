import { Route } from '@angular/router';
import { describe, expect, it } from 'vitest';

import { appRoutes } from '../../../app.routes';
import { authGuard } from '../../../auth/auth.guard';
import { EspacioVentaLayoutComponent } from './espacio-venta-layout.component';

function rutaTpvVenta(): Route {
  const ruta = appRoutes.find((candidata) => candidata.path === 'tpv/venta');
  expect(ruta, 'falta la ruta de primer nivel /tpv/venta').toBeDefined();
  return ruta as Route;
}

describe('/tpv/venta fuera del shell administrativo', () => {
  it('es una ruta de primer nivel con authGuard y capacidadGuard', () => {
    const ruta = rutaTpvVenta();

    expect(ruta.canActivate).toContain(authGuard);
    expect(ruta.canActivateChild?.length).toBeGreaterThan(0);
    expect(ruta.children?.some((hija) => hija.path === '')).toBe(true);
  });

  it('monta el espacio de venta y no el shell', async () => {
    const ruta = rutaTpvVenta();
    const componente = await ruta.loadComponent?.();

    expect(componente).toBe(EspacioVentaLayoutComponent);
    expect(ruta.loadComponent?.toString()).not.toContain('ShellLayoutComponent');
  });

  it('el resto de rutas de tpv sigue colgando del shell', () => {
    const shell = appRoutes.find((ruta) => ruta.path === '' && ruta.children !== undefined);
    const tpv = shell?.children?.find((ruta) => ruta.path === 'tpv');

    expect(tpv?.children?.some((ruta) => ruta.path === 'caja')).toBe(true);
    const indiceReal = appRoutes.findIndex((ruta) => ruta.path === 'tpv/venta');
    const indiceShell = appRoutes.findIndex((ruta) => ruta.path === '' && ruta.children !== undefined);
    expect(indiceReal).toBeGreaterThanOrEqual(0);
    expect(indiceReal).toBeLessThan(indiceShell);
  });
});
