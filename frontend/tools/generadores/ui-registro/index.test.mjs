import { createRequire } from 'node:module';
import { ESLint, Linter } from 'eslint';
import { fileURLToPath } from 'node:url';
import { templateParser } from 'angular-eslint';
import { describe, expect, it } from 'vitest';

import * as formatoPorPipe from '../../eslint-rules/formato-por-pipe.mjs';
import * as sinColor from '../../eslint-rules/sin-color-en-plantilla.mjs';
import * as sinCargando from '../../eslint-rules/sin-texto-cargando.mjs';

const generar = createRequire(import.meta.url)('./index.cjs');

const opcionesMaestro = {
  entidad: 'nota-credito',
  plural: 'notas-credito',
  modulo: 'notas-credito',
  clave: 'notas-credito',
  endpoint: '/notas-credito',
  variante: 'maestro',
};

const opcionesDocumento = { ...opcionesMaestro, plural: 'notas-credito', variante: 'documento' };

function arbol(existentes = []) {
  const archivos = new Map(existentes.map((ruta) => [ruta, 'ya estaba']));

  return {
    archivos,
    exists: (ruta) => archivos.has(ruta),
    write: (ruta, contenido) => archivos.set(ruta, contenido),
  };
}

const raiz = 'apps/pos/src/app/modules/notas-credito/pages/notas-credito-registro';
const componente = `${raiz}/notas-credito-registro.component`;

describe('generador ui-registro', () => {
  it('crea un solo componente, su plantilla y su spec', async () => {
    const tree = arbol();
    await generar(tree, opcionesMaestro);

    expect([...tree.archivos.keys()].sort()).toEqual([
      `${componente}.html`,
      `${componente}.spec.ts`,
      `${componente}.ts`,
    ]);
  });

  it('la variante maestro usa ui-registro, cabecera y secciones', async () => {
    const tree = arbol();
    await generar(tree, opcionesMaestro);
    const html = tree.archivos.get(`${componente}.html`);

    expect(html).toContain('<ui-registro');
    expect(html).toContain('variante="maestro"');
    expect(html).toContain('<ui-registro-cabecera');
    expect(html).toContain('<ui-section cuerpo');
    expect(html).not.toContain('<ui-lineas');
    expect(html).not.toContain('<ui-totales');
  });

  it('en maestro distingue lectura, edición y la única pestaña de auditoría', async () => {
    const tree = arbol();
    await generar(tree, opcionesMaestro);
    const html = tree.archivos.get(`${componente}.html`);
    const ts = tree.archivos.get(`${componente}.ts`);

    expect(ts).toContain("import { ModoRegistro, RegistroComponent } from '@nianva/ui-registro';");
    expect(html).toContain("@if (modo() === 'edicion')");
    expect(html).toContain('[iniciarCerrada]="true"');
    expect(html).not.toContain('PENDIENTE');
  });

  it('la variante documento agrega ui-lineas y ui-totales', async () => {
    const tree = arbol();
    await generar(tree, opcionesDocumento);
    const html = tree.archivos.get(`${componente}.html`);

    expect(html).toContain('variante="documento"');
    expect(html).toContain('<ui-lineas');
    expect(html).toContain('<ui-totales');
    expect(html).toContain('editable');
  });

  it('decide el modo por la ruta y permite volver a lectura sin recargar', async () => {
    const tree = arbol();
    await generar(tree, opcionesMaestro);
    const ts = tree.archivos.get(`${componente}.ts`);

    expect(ts).toContain("paramMap.get('id')");
    expect(ts).toContain("this.id === null ? 'edicion' : 'lectura'");
    expect(ts).toContain("this.modo.set('lectura')");
    const html = tree.archivos.get(`${componente}.html`);
    expect(html).toContain('(editar)="editar()"');
    expect(html).toContain('(cancelar)="cancelar()"');
    expect(html).toContain('[enviando]="enviando()"');
  });

  it('la plantilla generada pasa las reglas de lint propias', async () => {
    const tree = arbol();
    await generar(tree, opcionesDocumento);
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

    expect(linter.verify(tree.archivos.get(`${componente}.html`), config, { filename: 'registro.html' })).toEqual([]);
  });

  it('genera codigo sin dependencias retiradas y pasa ESLint raiz', async () => {
    const tree = arbol();
    await generar(tree, opcionesDocumento);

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

  it('el maestro asocia Guardar de la barra con el formulario', async () => {
    const tree = arbol();
    await generar(tree, opcionesMaestro);
    const html = tree.archivos.get(componente + '.html');
    expect(html).toMatch(/<ui-registro\b[\s\S]*?formulario="form-[^"]+"/);
    expect(html).toMatch(/<form id="form-[^"]+" \(ngSubmit\)="guardar\(\)"/);
    expect(html).not.toMatch(/<(button|ui-btn-enviar)\b|\(guardar\)=/);
  });

  it('no sobrescribe archivos que ya existen', async () => {
    const tree = arbol([`${componente}.ts`]);

    await expect(generar(tree, opcionesMaestro)).rejects.toThrow(/ya existen/);
    expect(tree.archivos.get(`${componente}.ts`)).toBe('ya estaba');
    expect(tree.archivos.size).toBe(1);
  });

  it('rechaza opciones invalidas y una variante desconocida', async () => {
    await expect(generar(arbol(), { ...opcionesMaestro, entidad: 'NotaCredito' })).rejects.toThrow(/kebab-case/);
    await expect(generar(arbol(), { ...opcionesMaestro, endpoint: 'notas' })).rejects.toThrow(/endpoint/);
    await expect(generar(arbol(), { ...opcionesMaestro, variante: 'otra' })).rejects.toThrow(/variante/);
  });
});
