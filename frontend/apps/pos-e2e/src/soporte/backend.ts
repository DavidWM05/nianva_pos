import { execFileSync } from 'node:child_process';
import { createHmac } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import concesion from '../../concesion-instalacion.json';
import { PASSWORD } from './sesion';

/**
 * 50j: datos que el e2e de auth no puede obtener por la API (el secreto TOTP del admin, un
 * token de restablecimiento, un usuario sin 2FA). Corre PHP contra la misma SQLite y la misma
 * APP_KEY que levanta backend-server.mjs (ver playwright.config.ts), nunca contra la base de
 * desarrollo.
 */
const backendRoot = path.resolve(__dirname, '../../../../../backend');
const entorno = {
  ...process.env,
  APP_ENV: 'local',
  LICENCIAS_PERMITIR_CONCESION_LOCAL: 'true',
  POS_ENTORNO_INSTALADO: 'propio',
  POS_CONCESION_INSTALACION: JSON.stringify(concesion),
  APP_KEY: `base64:${Buffer.alloc(32, 7).toString('base64')}`,
  DB_CONNECTION: 'sqlite',
  DB_DATABASE: path.join(backendRoot, 'storage/framework/testing/pos-e2e.sqlite'),
  CACHE_STORE: 'array',
  QUEUE_CONNECTION: 'sync',
  // El mismo hash que el backend del e2e (playwright.config.ts): un usuario creado aquí con
  // otro driver no podría entrar.
  HASH_DRIVER: 'bcrypt',
  BCRYPT_ROUNDS: '4',
};

/** Ejecuta `codigo` con Laravel ya arrancado y devuelve lo que imprime. */
function enBackend(codigo: string): string {
  const carpeta = mkdtempSync(path.join(tmpdir(), 'pos-e2e-'));
  const script = path.join(carpeta, 'script.php');
  writeFileSync(
    script,
    [
      '<?php',
      `require ${JSON.stringify(path.join(backendRoot, 'vendor/autoload.php'))};`,
      `$app = require ${JSON.stringify(path.join(backendRoot, 'bootstrap/app.php'))};`,
      '$app->make(Illuminate\\Contracts\\Console\\Kernel::class)->bootstrap();',
      'use App\\Modules\\Nucleo\\Models\\Usuario;',
      codigo,
    ].join('\n'),
  );

  try {
    return execFileSync('php', [script], { cwd: backendRoot, env: entorno, encoding: 'utf8' }).trim();
  } finally {
    rmSync(carpeta, { recursive: true, force: true });
  }
}

const usuario = (correo: string) => `Usuario::sinTenant()->where('correo', ${JSON.stringify(correo)})->firstOrFail()`;

/** Crea la terminal predeterminada si la sucursal del usuario no tiene ninguna. */
/** Tren G1: baja la inactividad del tenant para no esperar 29 minutos en el e2e. */
export function conMinutosInactividad(correo: string, minutos: number): void {
  enBackend(`
    $usuario = ${usuario(correo)};
    App\\Modules\\Nucleo\\Models\\ConfiguracionSeguridad::where('tenant_id', $usuario->tenant_id)
        ->update(['minutos_inactividad' => ${minutos}]);
  `);
}

export function crearTerminalDeCaja(correo: string): number {
  return Number(enBackend(String.raw`
    $usuario = ${usuario(correo)};
    echo App\Modules\Nucleo\Models\Terminal::sinTenant()->firstOrCreate([
        'tenant_id' => $usuario->tenant_id,
        'sucursal_id' => $usuario->sucursal_id,
        'nombre' => 'Caja principal',
    ])->id;
  `));
}

/** Retira el método creado por el spec para que los cortes posteriores usen su propio escenario. */
export function limpiarMetodoPago(correo: string, nombre: string): void {
  enBackend(String.raw`
    $usuario = ${usuario(correo)};
    App\Modules\Nucleo\Models\MetodoPago::sinTenant()
        ->where('tenant_id', $usuario->tenant_id)
        ->where('nombre', ${JSON.stringify(nombre)})
        ->delete();
  `);
}

/** Secreto TOTP (base32) de un usuario con 2FA confirmado. */
export function secretoDosFactor(correo: string): string {
  return enBackend(`echo ${usuario(correo)}->two_factor_secret;`);
}

/** Token de restablecimiento de contrasena, como el del enlace del correo. */
export function tokenDeRestablecimiento(correo: string): string {
  return enBackend(`echo Illuminate\\Support\\Facades\\Password::broker()->createToken(${usuario(correo)});`);
}

/**
 * Crea `correo` con el tenant, la sucursal y los roles de `base`, la contrasena del escenario y
 * sin 2FA. Si ya existe, lo deja igual que recien creado (asi el spec se puede repetir).
 */
export function crearUsuarioComo(base: string, correo: string): void {
  enBackend(`
    $base = ${usuario(base)};
    $nuevo = Usuario::sinTenant()->where('correo', ${JSON.stringify(correo)})->first()
        ?? Usuario::factory()->create([
            'tenant_id' => $base->tenant_id,
            'sucursal_id' => $base->sucursal_id,
            'correo' => ${JSON.stringify(correo)},
            'nombre' => 'E2e',
            'apellido' => 'Auth',
        ]);
    $nuevo->forceFill([
        'password' => ${JSON.stringify(PASSWORD)},
        'two_factor_secret' => null,
        'two_factor_confirmed_at' => null,
        'two_factor_recovery_codes' => null,
    ])->save();
    $nuevo->roles()->sync($base->roles()->pluck('roles.id'));
  `);
}

/**
 * SEG-12: deja `correo` con el PIN de caja `pin` (con hash, como PUT /sesion/pin). Asi cada spec de
 * bloqueo o de supervisor no depende de que otro lo haya dado de alta por pantalla.
 */
export function conPinDeCaja(correo: string, pin: string): void {
  enBackend(`${usuario(correo)}->forceFill(['pin_caja_hash' => Illuminate\\Support\\Facades\\Hash::make(${JSON.stringify(pin)})])->save();`);
}

/**
 * SEG-05: un supervisor con los roles de `base`, el nombre dado (para elegirlo en el dialogo) y su
 * PIN de caja. Si ya existe, lo deja igual que recien creado.
 */
export function crearSupervisor(base: string, correo: string, nombre: string, pin: string): void {
  crearUsuarioComo(base, correo);
  enBackend(`${usuario(correo)}->forceFill(['nombre' => ${JSON.stringify(nombre)}, 'apellido' => null])->save();`);
  conPinDeCaja(correo, pin);
}

/**
 * Prepara una sucursal aislada con existencias del escenario de abarrotes. Tren I: el nombre es
 * único por tenant (índice de sucursales), así que cada spec pasa el suyo para no chocar con otros.
 */
export function prepararSucursalMulticaja(correo: string, terminales: readonly string[], nombreSucursal = 'Sucursal Multicaja'): void {
  enBackend(String.raw`
    $base = Usuario::sinTenant()->where('correo', 'vendedor@abarrotes.test')->firstOrFail();
    $sucursal = App\Modules\Nucleo\Models\Sucursal::factory()->create(['tenant_id' => $base->tenant_id, 'nombre' => ${JSON.stringify(nombreSucursal)}]);
    $operador = Usuario::factory()->create([
        'tenant_id' => $base->tenant_id, 'sucursal_id' => $sucursal->id,
        'correo' => ${JSON.stringify(correo)}, 'password' => ${JSON.stringify(PASSWORD)},
    ]);
    $operador->roles()->sync($base->roles()->pluck('roles.id'));
    foreach (json_decode(${JSON.stringify(JSON.stringify(terminales))}, true, flags: JSON_THROW_ON_ERROR) as $nombre) {
        App\Modules\Nucleo\Models\Terminal::factory()->create(['sucursal_id' => $sucursal->id, 'nombre' => $nombre]);
    }
    $variantes = App\Modules\Inventario\Models\ProductoVariante::sinTenant()
        ->whereHas('producto', fn ($query) => $query->withoutGlobalScopes()->where('tenant_id', $base->tenant_id)->where('nombre', 'Agua 1L'))
        ->pluck('id');
    foreach ($variantes as $variante) {
        App\Modules\Inventario\Models\InventarioStock::factory()->create([
            'sucursal_id' => $sucursal->id, 'variante_id' => $variante, 'stock_actual' => 10,
        ]);
    }
  `);
}

/**
 * C4: `correo` en la sucursal activa `nombreSucursal` del tenant de `base` (la crea si no existe),
 * con los roles de `base` y su mismo secreto 2FA ya confirmado (el rol lo exige; el spec entra con
 * `codigoTotp(secretoDosFactor(correo))`). Así un traspaso tiene a quién llegar.
 */
export function crearUsuarioEnSucursal(base: string, correo: string, nombreSucursal: string): void {
  crearUsuarioComo(base, correo);
  enBackend(String.raw`
    $base = ${usuario(base)};
    $sucursal = App\Modules\Nucleo\Models\Sucursal::sinTenant()
        ->where('tenant_id', $base->tenant_id)->where('nombre', ${JSON.stringify(nombreSucursal)})->first()
        ?? App\Modules\Nucleo\Models\Sucursal::factory()->create(['tenant_id' => $base->tenant_id, 'nombre' => ${JSON.stringify(nombreSucursal)}]);
    ${usuario(correo)}->forceFill([
        'sucursal_id' => $sucursal->id,
        'two_factor_secret' => $base->two_factor_secret,
        'two_factor_confirmed_at' => now(),
    ])->save();
  `);
}

/** Codigo TOTP de 6 digitos (RFC 6238, SHA-1, 30 s), como el de una app de autenticacion. */
export function codigoTotp(secreto: string, instante = Date.now()): string {
  const alfabeto = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const bits = [...secreto.replace(/=+$/, '').toUpperCase()]
    .map((letra) => alfabeto.indexOf(letra).toString(2).padStart(5, '0'))
    .join('');
  const clave = Buffer.from((bits.match(/.{8}/g) ?? []).map((byte) => parseInt(byte, 2)));
  const contador = Buffer.alloc(8);
  contador.writeBigUInt64BE(BigInt(Math.floor(instante / 30000)));
  const hmac = createHmac('sha1', clave).update(contador).digest();
  const inicio = hmac[hmac.length - 1] & 0xf;

  return String((hmac.readUInt32BE(inicio) & 0x7fffffff) % 1_000_000).padStart(6, '0');
}

/**
 * 50n-a: `correo` (creado como `base`) recibe ademas un rol del tenant con `permisos`
 * ("modulo.accion"). Asi un vendedor ve un reporte sin usar el rol admin, que exige 2FA.
 */
export function usuarioConPermisosExtra(base: string, correo: string, nombreRol: string, permisos: readonly string[]): void {
  crearUsuarioComo(base, correo);
  enBackend(`
    $base = ${usuario(base)};
    $rol = App\\Modules\\Nucleo\\Models\\Rol::query()->where('tenant_id', $base->tenant_id)->where('nombre', ${JSON.stringify(nombreRol)})->first()
        ?? App\\Modules\\Nucleo\\Models\\Rol::factory()->create(['tenant_id' => $base->tenant_id, 'nombre' => ${JSON.stringify(nombreRol)}]);
    foreach (${JSON.stringify(permisos)} as $permiso) {
        [$modulo, $accion] = explode('.', $permiso, 2);
        $rol->permisos()->syncWithoutDetaching([App\\Modules\\Nucleo\\Models\\Permiso::query()->where('modulo', $modulo)->where('accion', $accion)->firstOrFail()->id]);
    }
    ${usuario(correo)}->roles()->syncWithoutDetaching([$rol->id]);
  `);
}

/**
 * Un rol del tenant de `base` asignado a `correo` (creado como `base`): el backend no deja
 * eliminarlo mientras tenga usuarios. Si ya existe, lo reutiliza.
 */
export function rolConUsuarioAsignado(base: string, nombreRol: string, correo: string): void {
  crearUsuarioComo(base, correo);
  enBackend(`
    $base = ${usuario(base)};
    $rol = App\\Modules\\Nucleo\\Models\\Rol::query()->where('tenant_id', $base->tenant_id)->where('nombre', ${JSON.stringify(nombreRol)})->first()
        ?? App\\Modules\\Nucleo\\Models\\Rol::factory()->create(['tenant_id' => $base->tenant_id, 'nombre' => ${JSON.stringify(nombreRol)}]);    ${usuario(correo)}->roles()->syncWithoutDetaching([$rol->id]);
  `);
}

/** Prepara identidades de caja y un comprador para la doble autorización de una venta. */
export function prepararCreditoE2e(cajero: string, supervisor: string, cliente: string): void {
  enBackend(String.raw`
    $cajero = ${usuario(cajero)};
    $supervisor = ${usuario(supervisor)};
    $rol = App\Modules\Nucleo\Models\Rol::firstOrCreate(['tenant_id' => $cajero->tenant_id, 'nombre' => 'Crédito E2E']);
    $rol->permisos()->sync(App\Modules\Nucleo\Models\Permiso::whereIn('nombre', [
        'ventas.credito', 'ventas.autorizar_descuento', 'supervisor.autorizar', 'cuentas_cobrar.ver',
    ])->pluck('id'));
    $cajero->roles()->syncWithoutDetaching([$rol->id]);
    $supervisor->roles()->syncWithoutDetaching([$rol->id]);
    $configuracion = App\Modules\Configuracion\Models\ConfiguracionTenant::withoutGlobalScopes()
        ->where('tenant_id', $cajero->tenant_id)->firstOrFail();
    $configuracion->update(['margen_descuento_supervisor' => '5.00']);
    App\Modules\Crm\Models\Cliente::withoutGlobalScopes()->firstOrCreate([
        'tenant_id' => $cajero->tenant_id, 'nombre' => ${JSON.stringify(cliente)},
    ], ['activo' => true, 'limite_credito' => '20.00', 'dias_credito' => 7]);
  `);
}

/**
 * D5: existencia inicial de la primera variante de un producto del tenant del usuario, en su
 * sucursal, por la misma Action que el saldo inicial. Para vender sin pasar por la compra.
 */
export function cargarExistenciaInicial(correo: string, producto: string, cantidad: number): void {
  enBackend(String.raw`
    $u = ${usuario(correo)};
    app(App\Modules\Nucleo\Services\TenantContext::class)->set(App\Modules\Nucleo\Models\Tenant::findOrFail($u->tenant_id));
    $variante = App\Modules\Inventario\Models\ProductoVariante::query()
        ->whereHas('producto', fn ($q) => $q->where('nombre', ${JSON.stringify(producto)}))
        ->orderBy('id')->firstOrFail();
    app(App\Aplicacion\Inventario\CargarStockInicial::class)->ejecutar(
        new App\Modules\Inventario\Dtos\CargaInicialInventarioDto($variante->id, (int) $u->sucursal_id, ${cantidad}, $u->id),
    );
  `);
}

export function prepararProductosMarco(correo: string, nombres: readonly string[]): void {
  enBackend(String.raw`
    $usuario = ${usuario(correo)};
    $base = App\Modules\Inventario\Models\Producto::sinTenant()
        ->where('tenant_id', $usuario->tenant_id)->where('nombre', 'Agua 1L')->firstOrFail();
    foreach (${JSON.stringify(nombres)} as $nombre) {
        $producto = App\Modules\Inventario\Models\Producto::factory()->create([
            'tenant_id' => $usuario->tenant_id,
            'categoria_id' => $base->categoria_id,
            'departamento_id' => $base->departamento_id,
            'nombre' => $nombre,
            'precio_venta' => '120.00',
        ]);
        $variante = App\Modules\Inventario\Models\ProductoVariante::factory()->create([
            'producto_id' => $producto->id,
        ]);
        App\Modules\Inventario\Models\InventarioStock::factory()->create([
            'sucursal_id' => $usuario->sucursal_id,
            'variante_id' => $variante->id,
            'stock_actual' => 50,
        ]);
    }
  `);
}
