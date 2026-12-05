import { EnvironmentInjector, createEnvironmentInjector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Route } from '@angular/router';
import { ClienteService } from '@nianva/domain-crm';
import { ProductoService } from '@nianva/domain-inventario';
import { InsumoService } from '@nianva/domain-produccion';
import { firstValueFrom, of } from 'rxjs';
import { expect, it, vi } from 'vitest';

import { appConfig } from './app.config';
import { appRoutes } from './app.routes';
import { BUSCADOR_CLIENTE, BUSCADOR_INSUMO, BUSCADOR_VARIANTE_DE_PRODUCTO } from './core/buscadores-entidad.tokens';
import { ClienteActivoBuscadorService } from './modules/crm/cliente-activo-buscador.service';

function ruta(paths: string[], verificar: (inyector: EnvironmentInjector) => Promise<void>) {
  const shell = appRoutes.find((r) => r.path === '' && r.children);
  if (!shell) throw new Error('Falta el shell');
  const cadena: Route[] = [shell];
  for (const path of paths) {
    const siguiente = cadena.at(-1)?.children?.find((r) => r.path === path);
    if (!siguiente) throw new Error('Falta la ruta '+path);
    cadena.push(siguiente);
  }
  const inyectores: EnvironmentInjector[] = [];
  try {
    const ultimo = cadena.reduce((padre, r) => {
      const inyector = createEnvironmentInjector(r.providers ?? [], padre);
      inyectores.push(inyector);
      return inyector;
    }, TestBed.inject(EnvironmentInjector));
    return verificar(ultimo).finally(() => inyectores.reverse().forEach((i) => i.destroy()));
  } catch (error) {
    inyectores.reverse().forEach((i) => i.destroy());
    throw error;
  }
}

function configurar(listarInsumos = vi.fn()) {
  const tokens = new Set<unknown>([BUSCADOR_CLIENTE, BUSCADOR_INSUMO, BUSCADOR_VARIANTE_DE_PRODUCTO]);
  TestBed.configureTestingModule({ providers: [
    ...appConfig.providers.filter((p) => typeof p === 'object' && 'provide' in p && tokens.has(p.provide)),
    { provide: ClienteService, useValue: {} },
    { provide: ProductoService, useValue: { obtener: () => of({ producto: {
      variantes: [{ id: 1, activo: true }, { id: 2, activo: false }],
    } }) } },
    { provide: InsumoService, useValue: { listar: listarInsumos } },
  ] });
}

it.each([
  [['produccion', 'recetas/nuevo']],
  [['produccion', 'transformaciones/nuevo']],
  [['precios', 'listas', ':id']],
])('busca solo variantes activas en %s', async (paths) => {
  configurar();
  await ruta(paths, async (inyector) => {
    const variantes = await firstValueFrom(inyector.get(BUSCADOR_VARIANTE_DE_PRODUCTO).hijosDe(1));
    expect(variantes.map(({ id }) => id)).toEqual([1]);
  });
});

it('pide solo insumos activos en el alta de receta', async () => {
  const listar = vi.fn().mockReturnValue(of({ data: [] }));
  configurar(listar);
  await ruta(['produccion', 'recetas/nuevo'], async (inyector) => {
    await firstValueFrom(inyector.get(BUSCADOR_INSUMO).buscar('Harina'));
    expect(listar).toHaveBeenCalledWith(expect.anything(), { nombre: 'Harina', soloActivos: true });
  });
});

it('asigna listas de precio solo a clientes activos', async () => {
  configurar();
  await ruta(['precios', 'listas', ':id'], (inyector) => {
    expect(inyector.get(BUSCADOR_CLIENTE)).toBeInstanceOf(ClienteActivoBuscadorService);
    return Promise.resolve();
  });
});
