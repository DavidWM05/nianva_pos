import { describe, expect, it } from 'vitest';
import { appRoutes } from '../../../app.routes';

describe('Historial de cortes', () => {
  it('publica el listado y el detalle en el grupo TPV', () => {
    const tpv = appRoutes.flatMap((ruta) => ruta.children ?? []).find(({ path }) => path === 'tpv');
    expect(tpv?.children?.find(({ path }) => path === 'cortes')?.loadComponent).toBeDefined();
    expect(tpv?.children?.find(({ path }) => path === 'cortes/:id')?.loadComponent).toBeDefined();
  });
});
