import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { closeSync, mkdirSync, openSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const carpeta = dirname(fileURLToPath(import.meta.url));
const raiz = resolve(carpeta, '../..');
const compose = join(carpeta, 'compose.yml');
const rutas = ['ci.yml', 'catalogo-snapshots.yml'];
const servicios = {
  backend: ['backend', 'php'],
  frontend: ['frontend', 'node'],
  catalogo: ['catalogo', 'playwright'],
  e2e: ['e2e-backend', 'playwright-php'],
  concurrencia: ['concurrencia', 'php'],
  escaneo: ['escaneo-skip', 'node'],
};

export function opciones(args) {
  const solos = new Set();
  let base = 'origin/master';
  let actualizar = false;
  let completo = false;
  let ayuda = false;
  for (let i = 0; i < args.length; i++) {
    const opcion = args[i];
    if (opcion === '--solo') {
      const valor = args[++i];
      if (!valor) throw new Error('Falta el job de --solo.');
      for (const job of valor.split(',')) {
        if (!Object.hasOwn(servicios, job)) throw new Error('Job desconocido: ' + job);
        solos.add(job);
      }
    } else if (opcion === '--base') {
      base = args[++i];
      if (!base || base.startsWith('-')) throw new Error('Falta una referencia válida para --base.');
    } else if (opcion === '--actualizar-capturas') actualizar = true;
    else if (opcion === '--completo') completo = true;
    else if (opcion === '--help' || opcion === '-h') ayuda = true;
    else throw new Error('Opción desconocida: ' + opcion);
  }
  if (completo && (solos.size || actualizar)) {
    throw new Error('--completo no se combina con --solo ni --actualizar-capturas.');
  }
  if (actualizar) solos.add('catalogo');
  return { jobs: Object.keys(servicios).filter((job) => !solos.size || solos.has(job)), base, actualizar, ayuda, ...(completo ? { completo } : {}) };
}

export function firma(texto) {
  return createHash('sha256').update(texto.replace(/\r\n/g, '\n')).digest('hex');
}

export function verificarParidad(workflows, firmas) {
  for (const ruta of rutas) {
    if (firma(workflows[ruta]) !== firmas[ruta]) {
      throw new Error(ruta + ' cambió. Revisa su traducción local y actualiza paridad.json.');
    }
  }
}

const campo = (texto, nombre, sangria) =>
  new RegExp('^ {' + sangria + '}' + nombre + ': ([^\\n]+)', 'm').exec(texto)?.[1];

export function leerJobs(texto) {
  const cuerpo = texto.replace(/\r\n/g, '\n').split('\njobs:\n')[1];
  if (!cuerpo) throw new Error('Workflow sin jobs.');
  const jobs = new Map();
  const cabeceras = [...cuerpo.matchAll(/^  ([\w-]+):\n/gm)];
  for (const [i, m] of cabeceras.entries()) {
    const bloque = cuerpo.slice(m.index + m[0].length, cabeceras[i + 1]?.index);
    const [config, contenido] = bloque.split('\n    steps:\n');
    if (!contenido) throw new Error('Job sin pasos: ' + m[1]);
    const pasos = [...contenido.matchAll(/^      - name: (.+)$/gm)];
    if (pasos.length !== [...contenido.matchAll(/^      - /gm)].length) {
      throw new Error('Hay un paso sin nombre en ' + m[1]);
    }
    const entorno = /^    env:\n((?:^      \w+:.*\n)+)/m.exec(config)?.[1] ?? '';
    const env = Object.fromEntries([...entorno.matchAll(/^      (\w+): (.*)$/gm)].map((fila) => [
      fila[1], fila[2].replace(/^(['"])(.*)\1$/, '$2'),
    ]));
    jobs.set(m[1], {
      needs: campo(config, 'needs', 4),
      if: campo(config, 'if', 4),
      cwd: campo(config, 'working-directory', 8) ?? '.',
      env,
      pasos: pasos.map((p, j) => {
        const paso = contenido.slice(p.index + p[0].length, pasos[j + 1]?.index);
        const run = campo(paso, 'run', 8);
        const uses = campo(paso, 'uses', 8);
        if (!run && !uses) throw new Error('Paso sin run ni uses: ' + p[1]);
        return {
          nombre: p[1], uses, if: campo(paso, 'if', 8),
          shell: campo(paso, 'shell', 8),
          cwd: campo(paso, 'working-directory', 8),
          artifact: campo(paso, 'path', 10),
          run: run === '|' ? paso.split('\n        run: |\n')[1]?.split(/\n(?= {0,9}\S)/)[0]
            .split('\n').map((linea) => linea.replace(/^ {10}/, '')).join('\n') : run,
        };
      }),
    });
  }
  return jobs;
}

const accionesPreparadas = new Set([
  'actions/checkout@v4', 'actions/cache@v4', 'actions/setup-node@v4',
  'pnpm/action-setup@v4', 'shivammathur/setup-php@v2', 'actions/upload-artifact@v4',
]);

export function comandoLocal(paso) {
  if (paso.uses) {
    if (!accionesPreparadas.has(paso.uses)) throw new Error('Acción sin traducción local: ' + paso.uses);
    return null;
  }
  if (paso.nombre === 'Obtener la rama base para la linea base') return 'git cat-file -e "refs/ci-local/base^{commit}"';
  if (paso.run === 'pnpm exec playwright install --with-deps chromium') return 'test -d "$PLAYWRIGHT_BROWSERS_PATH"';
  return paso.run
    .replace('base_ref="${{ github.base_ref }}"', 'base_ref="refs/ci-local/base"')
    .replace('git show "origin/${base_ref}:', 'git show "${base_ref}:')
    .replace('base="HEAD^1"', 'base="refs/ci-local/base"')
    .replace('"$base" HEAD --', '"$base" --');
}

export function ejecutarPasos(job, ejecutar) {
  let fallo = false;
  for (const paso of job.pasos) {
    const condicion = paso.if;
    if (condicion && condicion !== 'failure()' && condicion !== "github.event_name == 'pull_request'") {
      throw new Error('Condición CI sin traducción local: ' + condicion);
    }
    if ((condicion === 'failure()') !== fallo) continue;
    if (ejecutar(paso) !== 0) fallo = true;
  }
  return fallo ? 1 : 0;
}

function salidaComando(exe, args, opts = {}) {
  const r = spawnSync(exe, args, { cwd: raiz, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024, ...opts });
  if (r.error || r.status !== 0) throw new Error(r.error?.message ?? r.stderr?.trim() ?? exe + ' falló.');
  return r.stdout;
}

export function ejecutarBash(script, args, input) {
  let bash = 'bash';
  if (process.platform === 'win32') {
    const git = spawnSync('git', ['--exec-path'], { cwd: raiz, encoding: 'utf8' });
    if (git.status !== 0) return git;
    bash = resolve(git.stdout.trim(), '../../../bin/bash.exe');
  }
  return spawnSync(bash, ['-c', script.replace(/\r\n/g, '\n'), 'ci-local', ...args], {
    cwd: raiz, input, encoding: 'utf8',
  });
}

export function clasificarSoloDocs(diff, nuevos = { status: 0, stdout: '' }) {
  if (diff.status !== 0 || diff.error || nuevos.status !== 0 || nuevos.error) return false;
  let script;
  try {
    script = readFileSync(join(carpeta, 'solo-docs.sh'), 'utf8');
  } catch {
    return false;
  }
  const r = ejecutarBash(script, ['tools/ci-local/solo-docs.txt'],
    Buffer.concat([Buffer.from(diff.stdout), Buffer.from(nuevos.stdout)]));
  return r.status === 0 && r.stdout.trim() === 'true';
}

function soloDocumentacion(base) {
  const git = (args) => spawnSync('git', args, { cwd: raiz, maxBuffer: 32 * 1024 * 1024 });
  const ref = git(['rev-parse', '--verify', '--end-of-options', base + '^{commit}']);
  if (ref.status !== 0) return false;
  return clasificarSoloDocs(
    git(['diff', '--name-only', '--no-renames', '-z', ref.stdout.toString().trim(), '--']),
    git(['ls-files', '-z', '--others', '--exclude-standard']),
  );
}

function prepararSnapshot(salida, base) {
  const git = (args) => salidaComando('git', args).trim();
  const cabeza = git(['rev-parse', '--verify', 'HEAD^{commit}']);
  const baseSha = git(['rev-parse', '--verify', '--end-of-options', base + '^{commit}']);
  const archivos = salidaComando('git', [
    'ls-files', '-z', '--cached', '--others', '--exclude-standard',
  ]).split('\0').filter(Boolean);
  // Un archivo rastreado borrado se retira dentro del contenedor.
  const borrados = new Set(salidaComando('git', ['ls-files', '-z', '--deleted']).split('\0'));
  writeFileSync(join(salida, 'archivos'), [...new Set(archivos)].filter((f) => !borrados.has(f)).join('\0') + '\0');
  writeFileSync(join(salida, 'borrados'), [...borrados].filter(Boolean).map((f) => f + '\0').join(''));
  salidaComando('tar', [
    '-cf', join(salida, 'arbol.tar'), '--null', '-T', join(salida, 'archivos'),
  ]);
  const fd = openSync(join(salida, 'git.pack'), 'w');
  try {
    salidaComando('git', ['pack-objects', '--stdout', '--revs'], {
      input: cabeza + '\n' + baseSha + '\n', stdio: ['pipe', fd, 'pipe'],
    });
  } finally {
    closeSync(fd);
  }
  return { cabeza, baseSha };
}

function ejecutarJob(clave, job, servicio, proyect, salida, resumen, snapshot, actualizar) {
  const args = ['compose', '-f', compose, '-p', proyect];
  let id;
  let numero = 0;
  const duracion = (inicio) => ((Date.now() - inicio) / 1000).toFixed(2);
  function paso(nombre, comando, argumentos) {
    const inicio = Date.now();
    const log = join(salida, clave + '-' + String(++numero).padStart(2, '0') + '.log');
    const fd = openSync(log, 'w');
    process.stdout.write(clave + ' · ' + nombre + '\n');
    let r;
    try {
      r = spawnSync(comando, argumentos, { cwd: raiz, stdio: ['ignore', fd, fd] });
      if (r.error) writeFileSync(fd, r.error.message + '\n');
    } finally {
      closeSync(fd);
    }
    const code = r.status ?? 1;
    resumen.push({ job: clave, paso: nombre, resultado: code ? 'FALLÓ (' + code + ')' : 'OK', segundos: duracion(inicio), log: basename(log) });
    return code;
  }
  function copiar(origen, destino) {
    const existe = spawnSync('docker', ['exec', id, 'test', '-d', '/workspace/' + origen]);
    if (existe.status !== 0) return 1;
    mkdirSync(dirname(destino), { recursive: true });
    return paso('Exportar ' + origen, 'docker', ['cp', id + ':/workspace/' + origen, destino]);
  }
  try {
    if (clave === 'concurrencia' && paso('Iniciar MySQL', 'docker', [...args, 'up', '-d', '--wait', 'mysql'])) {
      paso('Diagnóstico de MySQL', 'docker', [...args, 'logs', 'mysql']);
      return 1;
    }
    if (paso('Construir imagen', 'docker', [...args, 'build', servicio])) return 1;
    id = salidaComando('docker', [...args, 'run', '--no-deps', '--detach', servicio, 'sleep', 'infinity'])
      .trim().split(/\r?\n/).at(-1);
    if (!/^[0-9a-f]{64}$/.test(id)) throw new Error('Docker no devolvió un ID de contenedor.');
    const entrada = '/salida/' + basename(salida);
    if (paso('Preparar árbol aislado', 'docker', [
      'exec', id, 'bash', '-c', 'tr -d "\\r" < /source/tools/ci-local/preparar.sh | bash -s -- "$@"',
      'preparar', entrada, snapshot.cabeza, snapshot.baseSha,
    ])) return 1;
    const env = { ...job.env, PRO01_AUTORIZADO: 'false' };
    if (clave === 'concurrencia') env.DB_HOST = 'mysql';
    const envArgs = Object.entries(env).flatMap(([k, v]) => ['-e', k + '=' + v]);
    let status = ejecutarPasos(job, (p) => {
      const run = comandoLocal(p);
      if (run === null) {
        if (p.uses === 'actions/upload-artifact@v4' && !(clave === 'catalogo' && actualizar)) {
          // GitHub no cambia el resultado si un artefacto de diagnóstico no existe.
          copiar(p.artifact, join(salida, clave, basename(p.artifact)));
        }
        return 0;
      }
      return paso(p.nombre, 'docker', [
        'exec', ...envArgs, '-w', '/workspace/' + (p.cwd ?? job.cwd), id,
        'bash', p.shell === 'bash' ? '-eo' : '-e', ...(p.shell === 'bash' ? ['pipefail'] : []), '-c', run,
      ]);
    });
    if (clave === 'catalogo' && actualizar && status === 0) {
      status = copiar('frontend/apps/catalogo-ui-e2e/src/__screenshots__/linux', join(salida, 'catalogo', 'linux')) || status;
    }
    return status;
  } finally {
    if (id && /^[0-9a-f]{64}$/.test(id)) spawnSync('docker', ['rm', '-f', id], { stdio: 'ignore' });
  }
}

function principal() {
  const config = opciones(process.argv.slice(2));
  if (config.ayuda) {
    process.stdout.write('node tools/ci-local/ci-local.mjs [--solo job[,job]] [--base ref] [--actualizar-capturas] [--completo]\n');
    return 0;
  }
  const flows = Object.fromEntries(rutas.map((nombre) => [
    nombre, readFileSync(join(raiz, '.github/workflows', nombre), 'utf8'),
  ]));
  verificarParidad(flows, JSON.parse(readFileSync(join(carpeta, 'paridad.json'), 'utf8')));
  const jobs = leerJobs(flows['ci.yml']);
  if (config.actualizar) jobs.set('catalogo', leerJobs(flows['catalogo-snapshots.yml']).get('generar-snapshots'));
  const ahora = Date.now();
  const proyect = 'nianva-ci-local-' + ahora + '-' + process.pid;
  const salida = join(carpeta, 'salida', new Date(ahora).toISOString().replace(/[:.]/g, '-') + '-' + process.pid);
  const resumen = [];
  const soloDocs = !config.completo && !config.actualizar && soloDocumentacion(config.base);
  if (soloDocs) {
    config.jobs = ['escaneo'];
    resumen.push({
      job: 'cambios',
      paso: 'solo documentación: se omiten backend, frontend, catálogo, e2e y concurrencia',
      resultado: 'OK',
      segundos: '—',
    });
  }
  let resultado = 0;
  mkdirSync(salida, { recursive: true });
  try {
    const snapshot = prepararSnapshot(salida, config.base);
    for (const clave of config.jobs) {
      const [job, servicio] = servicios[clave];
      try {
        resultado |= ejecutarJob(clave, jobs.get(job), servicio, proyect, salida, resumen, snapshot, config.actualizar);
      } catch (error) {
        resultado = 1;
        resumen.push({ job: clave, paso: error.message, resultado: 'FALLÓ', segundos: '—' });
      }
    }
  } finally {
    const args = ['compose', '-f', compose, '-p', proyect];
    if (config.jobs.includes('concurrencia')) {
      spawnSync('docker', [...args, 'rm', '-s', '-f', '-v', 'mysql'], { stdio: 'ignore' });
    }
    spawnSync('docker', [...args, 'down'], { stdio: 'ignore' });
    for (const archivo of ['git.pack', 'archivos', 'borrados', 'arbol.tar']) rmSync(join(salida, archivo), { force: true });
    const tabla = ['Job\tPaso\tResultado\tSegundos\tLog', ...resumen.map((fila) => [
      fila.job, fila.paso, fila.resultado, fila.segundos, fila.log ?? '',
    ].join('\t'))].join('\n') + '\n';
    writeFileSync(join(salida, 'resumen.tsv'), tabla);
    process.stdout.write('\n' + tabla + '\nSalida: ' + salida + '\n');
  }
  return resultado ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    process.exitCode = principal();
  } catch (error) {
    process.stderr.write(error.message + '\n');
    process.exitCode = 1;
  }
}
