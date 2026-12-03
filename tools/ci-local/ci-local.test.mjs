import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from '../../frontend/node_modules/vitest/dist/index.js';

import { clasificarSoloDocs, comandoLocal, ejecutarBash, ejecutarPasos, leerJobs, opciones, verificarParidad } from './ci-local.mjs';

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
    expect([...jobs.keys()]).toEqual(['cambios', 'concurrencia', 'backend', 'frontend', 'catalogo', 'e2e-backend', 'escaneo-skip']);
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

describe('clasificación de solo documentación', () => {
  const diff = (...rutas) => ({ status: 0, stdout: rutas.map((ruta) => ruta + '\0').join('') });

  it.each([
    ['el seguimiento de fases', ['docs/SEGUIMIENTO_FASES.md'], true],
    ['el contrato OpenAPI', ['docs/api/openapi.json'], false],
    ['el catálogo de códigos de error', ['docs/estandares/catalogo_error_code.md'], false],
    ['Markdown mezclado con PHP', ['docs/guia.md', 'backend/app/Controlador.php'], false],
    ['un README dentro de frontend', ['frontend/README.md'], true],
    ['un archivo de .claude', ['.claude/config.json'], true],
    ['un diff vacío', [], false],
  ])('clasifica %s', (_caso, rutas, esperado) => {
    expect(clasificarSoloDocs(diff(...rutas))).toBe(esperado);
  });

  it('trata un error de git como un cambio que requiere CI completo', () => {
    const error = { ...diff('docs/SEGUIMIENTO_FASES.md'), status: 128 };
    expect(clasificarSoloDocs(error)).toBe(false);
    expect(clasificarSoloDocs(diff(), error)).toBe(false);
  });

  it('incluye archivos nuevos sin rastrear en la decisión', () => {
    expect(clasificarSoloDocs(diff(), diff('docs/archivo nuevo.md'))).toBe(true);
    expect(clasificarSoloDocs(diff('docs/guia.md'), diff('frontend/src/nuevo.ts'))).toBe(false);
  });

  it('acepta --completo y rechaza mezclarlo con una selección parcial', () => {
    expect(opciones(['--completo'])).toMatchObject({ completo: true, jobs: opciones([]).jobs });
    expect(() => opciones(['--completo', '--solo', 'frontend'])).toThrow('--completo');
    expect(() => opciones(['--completo', '--actualizar-capturas'])).toThrow('--completo');
  });

  it('condiciona los cinco jobs pesados y deja el escaneo independiente', () => {
    const jobs = leerJobs(workflows['ci.yml']);
    for (const clave of ['concurrencia', 'backend', 'frontend', 'catalogo', 'e2e-backend']) {
      expect(jobs.get(clave)).toMatchObject({
        needs: 'cambios', if: "${{ !cancelled() && needs.cambios.outputs.solo_docs != 'true' }}",
      });
    }
    expect(jobs.get('escaneo-skip').needs).toBeUndefined();
    expect(jobs.get('escaneo-skip').if).toBeUndefined();
    expect(jobs.get('cambios').pasos.at(-1).run).toContain(
      'bash tools/ci-local/solo-docs.sh tools/ci-local/solo-docs.txt',
    );
  });
});

describe('patrones de codificación en Markdown', () => {
  function revisar(texto, extension = 'md') {
    const carpeta = mkdtempSync(join(tmpdir(), 'ci-codificacion-'));
    const ruta = join(carpeta, 'ejemplo.' + extension);
    try {
      writeFileSync(ruta, texto);
      const resultado = ejecutarBash('source <(sed "s/\\r$//" "$1")\nhallazgos_de_patrones "$2"\n', [
        'tools/ci-local/codificacion-patrones.sh', ruta.replace(/\\/g, '/'),
      ]);
      expect(resultado.status).toBe(0);
      return resultado.stdout;
    } finally {
      rmSync(carpeta, { recursive: true, force: true });
    }
  }

  it('acepta ambos patrones citados entre comillas invertidas simples', () => {
    expect(revisar('Antes: `categor??a` y `Â…`.\n')).toBe('');
  });

  it('señala los mismos patrones en prosa y conserva sus líneas', () => {
    const hallazgos = revisar('Cita: `categor??a`.\nEn prosa: categor??a y Â….\n');
    expect(hallazgos).toMatch(/Doble codificacion: .*:2/);
    expect(hallazgos).toMatch(/\?\?\+letra: .*:2/);
    expect(hallazgos).not.toMatch(/:1/);
  });

  it('mantiene los patrones visibles en otros tipos de archivo', () => {
    const hallazgos = revisar('`categor??a` y `Â…`.\n', 'txt');
    expect(hallazgos).toContain('Doble codificacion');
    expect(hallazgos).toContain('??+letra');
  });

  it('mantiene visibles los patrones entre delimitadores dobles o sin cierre', () => {
    const hallazgos = revisar('``categor??a``\n`Â…\n');
    expect(hallazgos).toMatch(/Doble codificacion: .*:2/);
    expect(hallazgos).toMatch(/\?\?\+letra: .*:1/);
  });
});
