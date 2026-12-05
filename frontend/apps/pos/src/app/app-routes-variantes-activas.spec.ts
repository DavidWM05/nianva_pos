import { EnvironmentInjector, createEnvironmentInjector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Route } from '@angular/router';
import { ProductoService } from '@nianva/domain-inventario';
import { firstValueFrom, of } from 'rxjs';
import { expect, it } from 'vitest';

import { appConfig } from './app.config';
import { appRoutes } from './app.routes';
import { BUSCADOR_VARIANTE_DE_PRODUCTO } from './core/buscadores-entidad.tokens';

it.each([
  ['venta', true],
  ['apartados', true],
  ['cotizaciones', true],
  ['editar cotización', false],
])('filtra variantes inactivas según el contexto de %s', async (operacion, soloActivas) => {
  const proveedor = appConfig.providers.find(
    (p) => typeof p === 'object' && 'provide' in p && p.provide === BUSCADOR_VARIANTE_DE_PRODUCTO,
  );
  if (!proveedor) throw new Error('Falta el proveedor global de variantes');
  const producto = { variantes: [{ id: 1, activo: true }, { id: 2, activo: false }] };
  TestBed.configureTestingModule({ providers: [proveedor, { provide: ProductoService, useValue: { obtener: () => of({ producto }) } }] });
  const shell = appRoutes.find((ruta) => ruta.path === '' && ruta.children);
  const modulo = shell?.children?.find((ruta) => ruta.path === (operacion === 'editar cotización' ? 'cotizaciones' : operacion));
  const cadena = operacion === 'venta'
    ? [appRoutes.find((ruta) => ruta.path === 'tpv/venta')]
    : [shell, modulo, modulo?.children?.find((ruta) => ruta.path === (soloActivas ? 'nuevo' : ':id'))];
  const inyectores: EnvironmentInjector[] = [];
  try {
    const ultimo = cadena.reduce((padre, ruta: Route | undefined) => {
      if (!ruta) throw new Error('No se encontró el contexto de '+operacion);
      const inyector = createEnvironmentInjector(ruta.providers ?? [], padre);
      inyectores.push(inyector);
      return inyector;
    }, TestBed.inject(EnvironmentInjector));
    const variantes = await firstValueFrom(ultimo.get(BUSCADOR_VARIANTE_DE_PRODUCTO).hijosDe(1));
    expect(variantes.map(({ id }) => id)).toEqual(soloActivas ? [1] : [1, 2]);
  } finally {
    inyectores.reverse().forEach((inyector) => inyector.destroy());
  }
});
