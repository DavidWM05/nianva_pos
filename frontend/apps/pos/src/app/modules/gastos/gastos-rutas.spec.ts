import type { Route } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { appRoutes } from '../../app.routes';

function buscar(rutas: Route[], path: string): Route | undefined {
  for (const ruta of rutas) {
    if (ruta.path === path) return ruta;
    const hija = ruta.children && buscar(ruta.children, path);
    if (hija) return hija;
  }
  return undefined;
}

describe('Rutas de Gastos', () => {
  it('abre listado, alta, detalle y categorías dentro de Gastos', () => {
    const rutas = buscar(appRoutes, 'gastos')?.children;
    expect(rutas?.map(({ path }) => path)).toEqual(['', 'nuevo', 'categorias', ':id']);
    expect(rutas?.every(({ loadComponent }) => !!loadComponent)).toBe(true);
  });
});
