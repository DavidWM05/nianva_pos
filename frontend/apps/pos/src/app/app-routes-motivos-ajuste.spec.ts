import { EnvironmentInjector, runInInjectionContext } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Route, Router, UrlTree, provideRouter } from '@angular/router';
import { SesionActualService } from '@nianva/domain-sesion';
import { describe, expect, it, vi } from 'vitest';

import { appRoutes } from './app.routes';

/** D28: el alta de un motivo de ajuste pide inventario.editar, como la ruta del servidor. */
describe('ruta /inventario/motivos-ajuste/nuevo', () => {
  function rutaNuevo(): Route {
    const buscar = (rutas: Route[] | undefined, path: string) => rutas?.find((r) => r.path === path);
    const shell = appRoutes.find((r) => r.path === '' && r.children);
    const motivos = buscar(buscar(shell?.children, 'inventario')?.children, 'motivos-ajuste');
    const nuevo = buscar(motivos?.children, 'nuevo');
    if (!nuevo) throw new Error('Falta la ruta motivos-ajuste/nuevo');
    return nuevo;
  }

  function activar(visible: (permiso: string) => boolean): unknown {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: SesionActualService, useValue: { visible: vi.fn(visible) } }],
    });
    const guardia = rutaNuevo().canActivate?.[0] as () => unknown;
    return runInInjectionContext(TestBed.inject(EnvironmentInjector), () => guardia());
  }

  it('entra con inventario.editar', () => {
    expect(activar((permiso) => permiso === 'inventario.editar')).toBe(true);
  });

  it('sin inventario.editar vuelve al listado', () => {
    const resultado = activar((permiso) => permiso === 'inventario.ver');

    expect(resultado).toBeInstanceOf(UrlTree);
    expect(TestBed.inject(Router).serializeUrl(resultado as UrlTree)).toBe('/inventario/motivos-ajuste');
  });
});
