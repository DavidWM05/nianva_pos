import { EnvironmentInjector, createEnvironmentInjector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Route } from '@angular/router';
import { ClienteService } from '@nianva/domain-crm';
import { describe, expect, it } from 'vitest';

import { appConfig } from './app.config';
import { appRoutes } from './app.routes';
import { BUSCADOR_CLIENTE } from './core/buscadores-entidad.tokens';
import { ClienteActivoBuscadorService } from './modules/crm/cliente-activo-buscador.service';
import { ClienteBuscadorService } from './modules/crm/cliente-buscador.service';

function resolverBuscador(seccion: string, path: string) {
  const shell = appRoutes.find((ruta) => ruta.path === '' && ruta.children);
  const padre = shell?.children?.find((ruta) => ruta.path === seccion);
  const hija = padre?.children?.find((ruta) => ruta.path === path);
  if (!shell || !padre || !hija) {
    throw new Error(`No existe la ruta ${seccion}/${path}`);
  }

  const proveedor = appConfig.providers.find(
    (entrada) => typeof entrada === 'object' && 'provide' in entrada && entrada.provide === BUSCADOR_CLIENTE,
  );
  if (!proveedor) {
    throw new Error('Falta el proveedor global de clientes');
  }

  TestBed.configureTestingModule({
    providers: [proveedor, { provide: ClienteService, useValue: {} }],
  });
  const raiz = TestBed.inject(EnvironmentInjector);
  const inyectores: EnvironmentInjector[] = [];
  try {
    const final = [shell, padre, hija].reduce((padreActual, ruta: Route) => {
      const inyector = createEnvironmentInjector(ruta.providers ?? [], padreActual);
      inyectores.push(inyector);
      return inyector;
    }, raiz);
    return { buscador: final.get(BUSCADOR_CLIENTE), global: raiz.get(BUSCADOR_CLIENTE) };
  } finally {
    inyectores.reverse().forEach((inyector) => inyector.destroy());
  }
}

describe('Buscador de clientes por ruta', () => {
  it.each([['tpv', 'venta'], ['apartados', 'nuevo'], ['apartados', ':id']])(
    'resuelve solo clientes activos para %s/%s',
    (seccion, path) => {
      const { buscador, global } = resolverBuscador(seccion, path);
      expect(buscador).toBeInstanceOf(ClienteActivoBuscadorService);
      expect(buscador).not.toBe(global);
    },
  );

  it('resuelve solo clientes activos al crear una cotización', () => {
    const { buscador, global } = resolverBuscador('cotizaciones', 'nuevo');
    expect(buscador).toBeInstanceOf(ClienteActivoBuscadorService);
    expect(buscador).not.toBe(global);
  });

  it('resuelve solo clientes activos al emitir una gift card', () => {
    const { buscador } = resolverBuscador('gift-cards', 'nuevo');
    expect(buscador).toBeInstanceOf(ClienteActivoBuscadorService);
  });

  it('conserva el buscador global al editar una cotización', () => {
    const { buscador, global } = resolverBuscador('cotizaciones', ':id');
    expect(buscador).toBe(global);
  });

  it('conserva el buscador de todos los clientes en el listado de cotizaciones', () => {
    const { buscador, global } = resolverBuscador('cotizaciones', '');
    expect(buscador).toBeInstanceOf(ClienteBuscadorService);
    expect(buscador).not.toBeInstanceOf(ClienteActivoBuscadorService);
    expect(buscador).toBe(global);
  });
});

function resolverEnCadena(cadena: Route[]) {
  const proveedor = appConfig.providers.find(
    (entrada) => typeof entrada === 'object' && 'provide' in entrada && entrada.provide === BUSCADOR_CLIENTE,
  );
  if (!proveedor) {
    throw new Error('Falta el proveedor global de clientes');
  }

  TestBed.configureTestingModule({
    providers: [proveedor, { provide: ClienteService, useValue: {} }],
  });
  const raiz = TestBed.inject(EnvironmentInjector);
  const inyectores: EnvironmentInjector[] = [];
  try {
    const final = cadena.reduce((padreActual, ruta: Route) => {
      const inyector = createEnvironmentInjector(ruta.providers ?? [], padreActual);
      inyectores.push(inyector);
      return inyector;
    }, raiz);
    return { buscador: final.get(BUSCADOR_CLIENTE), global: raiz.get(BUSCADOR_CLIENTE) };
  } finally {
    inyectores.reverse().forEach((inyector) => inyector.destroy());
  }
}

describe('Buscador de clientes en el espacio de venta (UI-21)', () => {
  // La venta se navega por la ruta de primer nivel, fuera del shell; la entrada dentro del
  // shell solo conserva el registro. El buscador de activos debe estar en la ruta que se usa.
  it('resuelve solo clientes activos en /tpv/venta fuera del shell', () => {
    const espacio = appRoutes.find((ruta) => ruta.path === 'tpv/venta');
    const pantalla = espacio?.children?.find((ruta) => ruta.path === '');
    if (!espacio || !pantalla) {
      throw new Error('No existe la ruta de primer nivel tpv/venta');
    }
    const { buscador, global } = resolverEnCadena([espacio, pantalla]);
    expect(buscador).toBeInstanceOf(ClienteActivoBuscadorService);
    expect(buscador).not.toBe(global);
  });
});
