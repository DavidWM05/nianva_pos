import { execFileSync, spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { generateKeyPairSync, sign } from 'node:crypto';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const backendRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../../../backend');
// Siempre su propia SQLite, nunca DB_DATABASE del entorno: este script corre migrate:fresh, y
// lanzado desde una terminal con la base de desarrollo configurada la borraria.
const sqlite = join(backendRoot, 'storage/framework/testing/pos-e2e.sqlite');

mkdirSync(dirname(sqlite), { recursive: true });
rmSync(sqlite, { force: true });
writeFileSync(sqlite, '');

const backendPort = process.env.POS_E2E_BACKEND_PORT ?? '8100';
const frontendPort = process.env.POS_E2E_FRONTEND_PORT ?? '4301';

const env = {
  ...process.env,
  DB_CONNECTION: 'sqlite',
  DB_DATABASE: sqlite,
  SESSION_DRIVER: 'database',
  SESSION_LIFETIME: '480',
  SESSION_SECURE_COOKIE: 'false',
  SESSION_DOMAIN: '127.0.0.1',
  SESSION_SAME_SITE: 'lax',
  APP_ENV: 'local',
  LICENCIAS_PERMITIR_CONCESION_LOCAL: 'true',
  POS_ENTORNO_INSTALADO: 'propio',
  POS_CONCESION_INSTALACION: readFileSync(new URL('./concesion-instalacion.json', import.meta.url), 'utf8'),
  APP_DEBUG: 'false',
  APP_KEY: process.env.APP_KEY ?? `base64:${Buffer.alloc(32, 7).toString('base64')}`,
  APP_URL: 'http://127.0.0.1:' + backendPort,
  FRONTEND_URL: 'http://127.0.0.1:' + frontendPort,
  SANCTUM_STATEFUL_DOMAINS: '127.0.0.1:' + frontendPort + ',127.0.0.1:' + backendPort,
  CORS_ALLOWED_ORIGINS: 'http://127.0.0.1:' + frontendPort,
  // SEG-12 y SEG-05: el bloqueo de la sesion y los intentos de PIN viven en la cache y deben durar
  // entre peticiones; `array` se vacia en cada una. La tabla `cache` es de esta misma SQLite, que
  // migrate:fresh deja vacia en cada corrida.
  CACHE_STORE: 'database',
  // Los limitadores de intentos (throttle:login, PIN, supervisor) siguen en `array`, como antes: la
  // suite inicia sesion con el mismo usuario muchas veces por minuto. Los limites los prueba PHPUnit.
  CACHE_LIMITER: 'array',
  QUEUE_CONNECTION: 'sync',
};

// P2: emisor falso con llaves efimeras; solo se usa con la concesion local.
const llavesDir = mkdtempSync(join(tmpdir(), 'pos-e2e-licencias-'));
const par = generateKeyPairSync('rsa', { modulusLength: 2048 });
writeFileSync(join(llavesDir, 'prueba.pem'), par.publicKey.export({ type: 'spki', format: 'pem' }));
// Configurable para correr dos suites e2e a la vez en la misma máquina; CI usa el valor por defecto.
const licenciasPort = Number(process.env.POS_E2E_LICENCIAS_PORT ?? '8110');
const licenciasFake = createServer((req, res) => {
  if (req.url !== '/api/validar-licencia' || req.method !== 'POST') {
    res.writeHead(404); res.end(); return;
  }
  let cuerpo = '';
  req.on('data', (trozo) => (cuerpo += trozo));
  req.on('end', () => {
    const datos = JSON.parse(cuerpo || '{}');
    if (typeof datos.codigo_activacion === 'string' && datos.codigo_activacion.startsWith('NI-MAL')) {
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ message: 'Licencia no encontrada.' })); return;
    }
    const codificar = (valor) => Buffer.from(JSON.stringify(valor)).toString('base64url');
    const tipo = String(datos.codigo_activacion).includes('GRACIA') ? 'anual' : 'pago_unico';
    const ayer = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    const cabecera = codificar({ alg: 'RS256', typ: 'JWT', kid: 'prueba' });
    const claims = codificar({
      producto_id: 321, identificador_instancia: datos.identificador_instancia, tipo,
      fecha_expiracion: tipo === 'anual' ? ayer : null,
      soporte_hasta: '2027-01-01', plan_codigo: 'pro',
      features: ['tpv', 'catalogo', 'caja', 'inventario', 'compras_proveedores', 'devoluciones', 'reportes', 'administracion', 'multicaja', 'clientes', 'apartados', 'cupones_promociones_mayoreo', 'credito_clientes', 'cotizaciones', 'notas_credito', 'gift_cards', 'reportes_csv', 'cxp', 'ventas_plazos', 'produccion', 'multisucursal'],
      cuotas: { terminales: 100, sucursales: 100 },
    });
    const firma = sign('RSA-SHA256', Buffer.from(`${cabecera}.${claims}`), par.privateKey).toString('base64url');
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ producto_slug: 'nianva-pos', tipo, estado: 'activa', token: `${cabecera}.${claims}.${firma}` }));
  });
});
licenciasFake.listen(licenciasPort, '127.0.0.1');
env.LICENCIAS_SERVIDOR_URL = 'http://127.0.0.1:' + licenciasPort;
env.LICENCIAS_PRODUCTO_ID = '321';
env.LICENCIAS_LLAVES = llavesDir;

function artisan(...argumentos) {
  execFileSync('php', ['artisan', ...argumentos, '--force'], {
    cwd: backendRoot,
    env,
    stdio: 'inherit',
  });
}

artisan('migrate:fresh');
artisan('db:seed', '--class=Database\\Seeders\\Escenarios\\EscenarioAbarrotesSeeder');

const permisos = `
$pdo = new PDO('sqlite:'.getenv('DB_DATABASE'));
$tenant = $pdo->query("select id from tenants where nombre = 'Abarrotes Escenario Granel'")->fetchColumn();
$rol = $pdo->query("select id from roles where tenant_id is null and nombre = 'vendedor'")->fetchColumn();
// Todos los permisos, solo en esta base de e2e: los e2e de pantallas (50a) recorren todo el
// menu. Se usa el vendedor y no el admin porque el admin exige 2FA; los permisos son la unica
// autoridad (SEG-03), asi que con ellos se llega a todas las pantallas.
$ids = $pdo->query("select id from permisos")->fetchAll(PDO::FETCH_COLUMN);
$stmt = $pdo->prepare('insert or ignore into rol_permisos (rol_id, permiso_id) values (?, ?)');
foreach ($ids as $id) {
    $stmt->execute([$rol, $id]);
}
`;

execFileSync('php', ['-r', permisos], {
  cwd: backendRoot,
  env,
  stdio: 'inherit',
});

// P2: un tenant por plan, con usuarios de prueba y una licencia revocada para el caso de solo lectura.
const planesSeed = String.raw`
require 'vendor/autoload.php';
$app = require 'bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
use App\Modules\Nucleo\Models\Tenant;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Models\Rol;
use App\Modules\Nucleo\Models\Terminal;
use App\Modules\Nucleo\Models\LicenciaLocal;
use Illuminate\Support\Facades\Hash;
$roles = Rol::whereNull('tenant_id')->where('nombre', 'vendedor')->firstOrFail();
$salida = [];
foreach ([
  'basico' => ['E2E Básico', 'vendedor+e2e-basico@abarrotes.test'],
  'avanzado' => ['E2E Avanzado', 'vendedor+e2e-avanzado@abarrotes.test'],
  'pro' => ['E2E Pro', 'vendedor+e2e-pro@abarrotes.test'],
  'solo_lectura' => ['E2E Solo lectura', 'vendedor+e2e-solo@abarrotes.test'],
  'gracia' => ['E2E Gracia', 'vendedor+e2e-gracia@abarrotes.test'],
] as $plan => [$nombre, $correo]) {
  $tenant = Tenant::factory()->create(['nombre' => $nombre]);
  $sucursal = Sucursal::factory()->create(['tenant_id' => $tenant->id, 'nombre' => 'Centro']);
  $usuario = Usuario::factory()->create([
    'tenant_id' => $tenant->id, 'sucursal_id' => $sucursal->id, 'correo' => $correo,
    'nombre' => 'E2E '.$plan, 'apellido' => null,
  ]);
  $usuario->forceFill(['password' => Hash::make('password-dev-123')])->save();
  $usuario->roles()->sync([$roles->id]);
  if ($plan === 'basico') {
    Terminal::factory()->create(['tenant_id' => $tenant->id, 'sucursal_id' => $sucursal->id, 'nombre' => 'Caja base']);
  }
  if ($plan === 'solo_lectura' || $plan === 'gracia') {
    LicenciaLocal::sinTenant()->create([
      'tenant_id' => $tenant->id, 'tipo' => 'pago_unico', 'estado' => 'revocada',
      'fecha_inicio' => now()->toDateString(),
      'codigo_activacion' => $plan === 'gracia' ? 'NI-GRACIA-0001' : 'NI-RECU-0001',
      'token_firmado' => null,
    ]);
  }
  $salida[$plan] = ['tenant_id' => $tenant->id, 'sucursal_id' => $sucursal->id, 'correo' => $correo];
}
echo json_encode($salida);
`;
const planes = JSON.parse(execFileSync('php', ['-r', planesSeed], { cwd: backendRoot, env, encoding: 'utf8' }).trim());
const features = {
  basico: ['tpv', 'catalogo', 'caja', 'inventario', 'compras_proveedores', 'devoluciones', 'reportes', 'administracion'],
  avanzado: ['tpv', 'catalogo', 'caja', 'inventario', 'compras_proveedores', 'devoluciones', 'reportes', 'administracion', 'multicaja', 'clientes', 'apartados', 'cupones_promociones_mayoreo', 'credito_clientes', 'cotizaciones', 'notas_credito', 'gift_cards', 'reportes_csv'],
  pro: ['tpv', 'catalogo', 'caja', 'inventario', 'compras_proveedores', 'devoluciones', 'reportes', 'administracion', 'multicaja', 'clientes', 'apartados', 'cupones_promociones_mayoreo', 'credito_clientes', 'cotizaciones', 'notas_credito', 'gift_cards', 'reportes_csv', 'cxp', 'ventas_plazos', 'produccion', 'multisucursal'],
  solo_lectura: ['tpv', 'catalogo', 'caja', 'inventario', 'compras_proveedores', 'devoluciones', 'reportes', 'administracion'],
  gracia: ['tpv', 'catalogo', 'caja', 'inventario', 'compras_proveedores', 'devoluciones', 'reportes', 'administracion'],
};
const cuotas = { basico: { terminales: 1, sucursales: 1 }, avanzado: { terminales: 3, sucursales: 1 }, pro: { terminales: 10, sucursales: 2 }, solo_lectura: { terminales: 1, sucursales: 1 }, gracia: { terminales: 1, sucursales: 1 } };
const concesiones = {};
for (const [plan, datos] of Object.entries(planes)) {
  concesiones[datos.tenant_id] = { plan_codigo: plan, features: features[plan], cuotas: cuotas[plan] };
}
env.POS_CONCESIONES_TENANT = JSON.stringify(concesiones);
const servidor = spawn('php', ['artisan', 'serve', '--host=127.0.0.1', '--port=' + backendPort, '--no-reload'], {
  cwd: backendRoot,
  env,
  stdio: 'inherit',
});

const detener = () => {
  servidor.kill();
  licenciasFake.close();
  rmSync(llavesDir, { recursive: true, force: true });
};

process.on('SIGINT', detener);
process.on('SIGTERM', detener);
servidor.on('exit', (codigo) => process.exit(codigo ?? 0));
