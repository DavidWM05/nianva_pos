import { createRequire } from 'node:module';
import { ESLint, Linter } from 'eslint';
import { fileURLToPath } from 'node:url';
import { templateParser } from 'angular-eslint';
import { describe, expect, it } from 'vitest';

import * as formatoPorPipe from '../../eslint-rules/formato-por-pipe.mjs';
import * as sinColor from '../../eslint-rules/sin-color-en-plantilla.mjs';
import * as sinCargando from '../../eslint-rules/sin-texto-cargando.mjs';

const generar = createRequire(import.meta.url)('./index.cjs');

const opciones = {
  entidad: 'nota-credito',
  plural: 'notas-credito',
  modulo: 'notas-credito',
  clave: 'notas-credito',
  endpoint: '/notas-credito',
  genero: 'f',
};

const raizDominio = 'libs/domain/notas-credito/src';
const indiceDominio = `${raizDominio}/index.ts`;

function arbol(existentes = [indiceDominio]) {
  const archivos = new Map(existentes.map((ruta) => [ruta, ruta === indiceDominio ? '// ya estaba' : 'ya estaba']));

  return {
    archivos,
    exists: (ruta) => archivos.has(ruta),
    read: (ruta) => archivos.has(ruta) ? Buffer.from(archivos.get(ruta)) : null,
    write: (ruta, contenido) => archivos.set(ruta, contenido),
  };
}

const raiz = 'apps/pos/src/app/modules/notas-credito';
const componente = `${raiz}/pages/notas-credito-listado/notas-credito-listado.component`;

describe('generador ui-listado', () => {
  it('crea el componente, su plantilla y su spec, el servicio y los tipos', async () => {
    const tree = arbol();
    await generar(tree, opciones);

    expect([...tree.archivos.keys()].sort()).toEqual([
      `${componente}.html`,
      `${componente}.spec.ts`,
      `${componente}.ts`,
      indiceDominio,
      `${raizDominio}/lib/nota-credito-listado.service.ts`,
      `${raizDominio}/lib/nota-credito.types.ts`,
    ]);
  });

  it('la plantilla sigue la composicion de UI-09', async () => {
    const tree = arbol();
    await generar(tree, opciones);
    const html = tree.archivos.get(`${componente}.html`);

    expect(html).toContain('<ui-page-header clave="notas-credito">');
    expect(html).toContain('<ui-btn-crear acciones objeto="nota credito" genero="f"');
    expect(html).toContain('<ui-filtro-busqueda');
    expect(html).toContain('(cambio)="buscar($event)"');
    expect(html.indexOf('<ui-filter-bar')).toBeLessThan(html.indexOf('<ui-tabla'));
    expect(html).toContain('(reintentar)="cargar()"');
    expect(html).toContain('[error]="fallo() ?');
    expect(html).toContain('[hayFiltros]="hayFiltros()"');
    expect(html).toContain('(limpiarFiltros)="limpiar()"');
    expect(html).not.toMatch(/\(click\)|\(rowClick\)|onRowSelect/);
  });

  it('nombra las clases a partir del kebab-case', async () => {
    const tree = arbol();
    await generar(tree, opciones);

    expect(tree.archivos.get(`${componente}.ts`)).toContain('export class NotasCreditoListadoComponent');
    expect(tree.archivos.get(`${raizDominio}/lib/nota-credito-listado.service.ts`)).toContain(
      'export class NotaCreditoListadoService',
    );
    expect(tree.archivos.get(`${raizDominio}/lib/nota-credito-listado.service.ts`)).toContain("urlApi('/notas-credito')");
  });

  it('la plantilla generada pasa las reglas de lint propias', async () => {
    const tree = arbol();
    await generar(tree, opciones);
    const reglas = { formatoPorPipe, sinColor, sinCargando };
    const linter = new Linter();
    const config = [
      {
        files: ['**/*.html'],
        languageOptions: { parser: templateParser },
        plugins: { nianva: { rules: Object.fromEntries(Object.values(reglas).map((r) => [r.RULE_NAME, r.rule])) } },
        rules: Object.fromEntries(Object.values(reglas).map((r) => [`nianva/${r.RULE_NAME}`, 'error'])),
      },
    ];

    expect(linter.verify(tree.archivos.get(`${componente}.html`), config, { filename: 'listado.html' })).toEqual([]);
  });

  it('genera codigo sin dependencias retiradas y pasa ESLint raiz', async () => {
    const tree = arbol();
    await generar(tree, opciones);

    expect([...tree.archivos.values()].join('\n')).not.toMatch(/primeng|@primeuix/);
    const eslint = new ESLint({
      cwd: fileURLToPath(new URL('../../../', import.meta.url)),
      overrideConfigFile: 'eslint.config.mjs',
    });
    for (const [ruta, contenido] of tree.archivos) {
      if (!ruta.endsWith('.ts')) {
        continue;
      }
      const resultados = await eslint.lintText(contenido, { filePath: ruta });

      expect(resultados.flatMap((resultado) => resultado.messages), ruta).toEqual([]);
    }
  });

  it('no sobrescribe archivos que ya existen', async () => {
    const tipos = `${raizDominio}/lib/nota-credito.types.ts`;
    const tree = arbol([indiceDominio, tipos]);

    await expect(generar(tree, opciones)).rejects.toThrow(/ya existen/);
    expect(tree.archivos.get(tipos)).toBe('ya estaba');
    expect(tree.archivos.get(indiceDominio)).toBe('// ya estaba');
    expect(tree.archivos.size).toBe(2);

    const exportado = arbol();
    await generar(exportado, opciones);
    const indice = exportado.archivos.get(indiceDominio);
    exportado.archivos.delete(`${raizDominio}/lib/nota-credito-listado.service.ts`);
    exportado.archivos.delete(tipos);
    for (const extension of ['ts', 'spec.ts', 'html']) {
      exportado.archivos.delete(`${componente}.${extension}`);
    }

    await generar(exportado, opciones);
    expect(exportado.archivos.get(indiceDominio)).toBe(indice);
  });

  it('rechaza opciones fuera de kebab-case o un endpoint sin barra', async () => {
    await expect(generar(arbol(), { ...opciones, entidad: 'NotaCredito' })).rejects.toThrow(/kebab-case/);
    await expect(generar(arbol(), { ...opciones, endpoint: 'notas' })).rejects.toThrow(/endpoint/);
  });
});

describe('variantes de filtros de UI-09', () => {
  const base = { entidad: 'venta', plural: 'ventas', modulo: 'tpv', clave: 'ventas', endpoint: '/ventas' };

  it('genera un maestro por defecto con filtros, URL y cancelación de cargas', () => {
    const salida = Object.values(generar.archivos(base)).join('\n');

    expect(salida).toContain("filtro_activo: '1'");
    expect(salida).toContain("value: ''");
    expect(salida).toContain('ui-filtro-seleccion');
    expect(salida).toContain('ui-filtro-orden');
    expect(salida).toContain('FiltrosUrlService');
    expect(salida).toContain('switchMap');
    expect(salida).toContain('[filtrosAplicados]');
  });

  it('genera un documento con estado y rango de fechas secundario', () => {
    const salida = Object.values(generar.archivos({ ...base, tipo: 'documento' })).join('\n');

    expect(salida).toContain('filtro_estado');
    expect(salida).toContain('filtro_fecha_desde');
    expect(salida).toContain('filtro_fecha_hasta');
    expect(salida).toMatch(/<ui-filtro-rango\s+secundario/);
    expect(salida).not.toContain('filtro_activo');
  });

  it('rechaza un tipo de listado desconocido', () => {
    expect(() => generar.validar({ ...base, tipo: 'otro' })).toThrow(/tipo/);
  });
});

it('genera un cliente HTTP específico dentro de la biblioteca del módulo', () => {
  const servicio = generar.archivos(opciones)[`${raizDominio}/lib/nota-credito-listado.service.ts`];
  expect(servicio).toContain('inject(HttpClient)');
  expect(servicio).toContain("urlApi('/notas-credito')");
});

describe('ubicación por dominio', () => {
  const indice = 'libs/domain/notas-credito/src/index.ts';
  const servicio = 'libs/domain/notas-credito/src/lib/nota-credito-listado.service.ts';
  const tipos = 'libs/domain/notas-credito/src/lib/nota-credito.types.ts';

  it('crea y exporta el servicio y los tipos en la biblioteca del módulo', async () => {
    const tree = arbol([indice]);
    await generar(tree, opciones);

    expect(tree.archivos.get(servicio)).toContain('inject(HttpClient)');
    expect(tree.archivos.get(tipos)).toContain('export interface NotaCredito');
    expect(tree.archivos.get(indice)).toContain("from './lib/nota-credito-listado.service'");
    expect(tree.archivos.get(indice)).toContain("from './lib/nota-credito.types'");
    expect(tree.archivos.get(indice)).toContain('ya estaba');
  });

  it('importa el servicio del dominio y deja la pantalla sin HttpClient', async () => {
    const tree = arbol([indice]);
    await generar(tree, opciones);

    const pantalla = tree.archivos.get(`${componente}.ts`);
    expect(pantalla).toContain("from '@nianva/domain-notas-credito'");
    expect(pantalla).not.toContain('HttpClient');
  });

  it('rechaza un dominio inexistente indicando la biblioteca que falta', async () => {
    const tree = arbol([]);
    await expect(generar(tree, { ...opciones, dominio: 'inexistente' }))
      .rejects.toThrow(/libs\/domain\/inexistente/);
    expect(tree.archivos.size).toBe(0);
  });
});
