import { readFileSync } from 'node:fs';
import { describe, expect, it } from '../../frontend/node_modules/vitest/dist/index.js';

import { comandoLocal, ejecutarPasos, leerJobs, opciones, verificarParidad } from './ci-local.mjs';

const workflows = Object.fromEntries(['ci.yml', 'catalogo-snapshots.yml'].map((ruta) => [
  ruta, readFileSync(new URL('../../.github/workflows/' + ruta, import.meta.url), 'utf8'),
]));
const firmas = JSON.parse(readFileSync(new URL('./paridad.json', import.meta.url), 'utf8'));

describe('opciones de CI local', () => {
  it('incluye los seis jobs y usa origin/master por defecto', () => {
    expect(opciones([])).toEqual({
      jobs: ['backend', 'frontend', 'catalogo', 'e2e', 'concurrencia', 'escaneo'],
      base: 'origin/master', actualizar: false, ayuda: false,
    });
  });

  it('combina filtros, elimina duplicados y admite una base explícita', () => {
    expect(opciones(['--solo', 'frontend,backend', '--solo', 'frontend', '--base', 'HEAD~1']))
      .toMatchObject({ jobs: ['backend', 'frontend'], base: 'HEAD~1' });
  });

  it('la actualización incluye el catálogo y respeta otros filtros', () => {
    expect(opciones(['--actualizar-capturas']).jobs).toEqual(['catalogo']);
    expect(opciones(['--solo', 'e2e', '--actualizar-capturas']).jobs).toEqual(['catalogo', 'e2e']);
  });

  it.each([['--solo'], ['--solo', 'desconocido'], ['--base', '--help'], ['--otra']])(
    'rechaza una opción inválida %s', (...args) => {
      expect(() => opciones(args)).toThrow();
    },
  );
});

describe('paridad con los workflows', () => {
  it('reconoce todos los jobs y ejecuta sus comandos en el orden declarado', () => {
    expect(() => verificarParidad(workflows, firmas)).not.toThrow();
    const jobs = leerJobs(workflows['ci.yml']);
    expect([...jobs.keys()]).toEqual(['concurrencia', 'backend', 'frontend', 'catalogo', 'e2e-backend', 'escaneo-skip']);
    const comandos = jobs.get('frontend').pasos.map(comandoLocal).filter(Boolean);
    expect(comandos.slice(-4)).toEqual([
      'pnpm stylelint', 'node tools/ui-baseline.mjs --check',
      'pnpm nx run-many -t build', 'pnpm nx run-many -t test',
    ]);
    expect(jobs.get('concurrencia').env.DB_CONNECTION).toBe('mysql');
  });

  it('rechaza un paso agregado al workflow que aún no se ha revisado', () => {
    const cambio = workflows['ci.yml'] + '\n      - name: Paso nuevo\n        run: exit 1\n';
    expect(() => verificarParidad({ ...workflows, 'ci.yml': cambio }, firmas)).toThrow(/ci.yml cambió/);
  });

  it('fija en ambos workflows y Dockerfile la versión exacta del lockfile', () => {
    const lock = readFileSync(new URL('../../frontend/pnpm-lock.yaml', import.meta.url), 'utf8');
    const imagen = 'mcr.microsoft.com/playwright:v' + /'@playwright\/test':\s+specifier: [^\r\n]+\s+version: ([0-9.]+)/.exec(lock)?.[1] + '-noble';
    const dockerfile = readFileSync(new URL('./Dockerfile', import.meta.url), 'utf8');
    expect(dockerfile).toContain('FROM ' + imagen + ' AS playwright-ci');
    for (const workflow of Object.values(workflows)) expect(workflow).toContain('image: ' + imagen);
  });

  it('ejecuta la guarda PRO-01 contra la base y el árbol sin commit', () => {
    const job = leerJobs(workflows['ci.yml']).get('escaneo-skip');
    const guarda = job.pasos.find((p) => p.nombre === 'Verificar que no bajen los metodos de test');
    expect(comandoLocal(guarda)).toContain('git diff --name-status -M "$base" --');
    expect(comandoLocal(guarda)).toContain('base="refs/ci-local/base"');
  });

  for (const [clave, job] of leerJobs(workflows['ci.yml'])) {
    it('propaga un fallo provocado en ' + clave, () => {
      const roto = job.pasos.find((p) => p.run && !p.if);
      const vistos = [];
      expect(ejecutarPasos(job, (p) => {
        vistos.push(p);
        return p === roto ? 23 : 0;
      })).toBe(1);
      expect(vistos).toContain(roto);
      expect(vistos.slice(vistos.indexOf(roto) + 1).every((p) => p.if === 'failure()')).toBe(true);
    });
  }
});
