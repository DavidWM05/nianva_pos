import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

/**
 * UI-20: toda entidad raiz con /x/nuevo y /x/:id usa la plantilla de registro.
 * Es una prueba estática sobre app.routes.ts y las plantillas: no monta la app.
 */
interface RutaFuente {
  path: string;
  load: string | null;
}

const RUTA_APP = resolve(process.cwd(), 'apps/pos/src/app/app.routes.ts');

const EXCEPCIONES: Record<string, string> = {
  'tpv/venta': 'el TPV tiene su propia ronda de diseño; no es un registro UI-20',
  login: 'autenticación',
  'two-factor/verify': 'autenticación',
  'two-factor/setup': 'autenticación',
  'forgot-password': 'autenticación',
  'reset-password': 'autenticación',
  'perfil/preferencias': 'preferencias del usuario, no un registro de entidad',
  'reportes/ventas': 'reporte',
  'reportes/crm': 'reporte',
  'reportes/cuentas-cobrar': 'reporte',
  'reportes/cuentas-pagar': 'reporte',
  'demo/vista-registro': 'demo de RecordTabs',
  'crm/campanas': 'alta sin ruta /:id',
  'produccion/insumos': 'alta sin ruta /:id',
  'produccion/recetas': 'alta sin ruta /:id',
  'produccion/ordenes': 'alta sin ruta /:id',
  'produccion/transformaciones': 'alta sin ruta /:id',
};

// Pantallas anteriores a UI-20. La lista solo baja: si una ya usa ui-registro,
// hay que sacarla de aquí; si aparece una nueva, el test falla.
const PENDIENTES: Record<string, string> = {
  'metodos-pago': 'pantalla anterior a UI-20',
  usuarios: 'pantalla anterior a UI-20',
  roles: 'pantalla anterior a UI-20',
  'inventario/productos': 'pantalla anterior a UI-20',
  'inventario/categorias': 'pantalla anterior a UI-20',
  'inventario/departamentos': 'pantalla anterior a UI-20',
  'inventario/atributos': 'pantalla anterior a UI-20',
  'precios/listas': 'pantalla anterior a UI-20',
  'precios/reglas': 'pantalla anterior a UI-20',
  'precios/cupones': 'pantalla anterior a UI-20',
  'crm/clientes': 'pantalla anterior a UI-20',
  apartados: 'pantalla anterior a UI-20',
  devoluciones: 'pantalla anterior a UI-20',
  'gift-cards': 'pantalla anterior a UI-20',
  prestamos: 'pantalla anterior a UI-20',
  pedidos: 'pantalla anterior a UI-20',
  'ventas-plazos': 'pantalla anterior a UI-20',
  terminales: 'pantalla anterior a UI-20',
};

const MIGRADAS = new Set(['sucursales', 'cotizaciones']);

function texto(node: ts.Node | undefined): string | null {
  return node !== undefined && ts.isStringLiteral(node) ? node.text : null;
}

function propiedad(objeto: ts.Expression | undefined, nombre: string): ts.Expression | undefined {
  if (objeto === undefined || ! ts.isObjectLiteralExpression(objeto)) return undefined;
  return objeto.properties.find(
    (p): p is ts.PropertyAssignment =>
      ts.isPropertyAssignment(p) &&
      (ts.isIdentifier(p.name) || ts.isStringLiteral(p.name)) &&
      p.name.text === nombre,
  )?.initializer;
}

function importDe(node: ts.Node | undefined): string | null {
  if (node === undefined) return null;
  let encontrado: string | null = null;
  const visitar = (actual: ts.Node): void => {
    if (encontrado !== null) return;
    if (
      ts.isCallExpression(actual) &&
      actual.expression.kind === ts.SyntaxKind.ImportKeyword &&
      actual.arguments.length > 0 &&
      ts.isStringLiteral(actual.arguments[0])
    ) {
      encontrado = actual.arguments[0].text;
      return;
    }
    ts.forEachChild(actual, visitar);
  };
  visitar(node);
  return encontrado;
}

function unir(base: string, path: string): string {
  return [base, path].filter((parte) => parte !== '').join('/');
}

function rutasFuente(): RutaFuente[] {
  const fuente = ts.createSourceFile(
    RUTA_APP,
    readFileSync(RUTA_APP, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TS,
  );
  const salida: RutaFuente[] = [];

  const recorrer = (lista: ts.Expression | undefined, base = ''): void => {
    if (lista === undefined || ! ts.isArrayLiteralExpression(lista)) return;
    for (const elemento of lista.elements) {
      if (! ts.isObjectLiteralExpression(elemento)) continue;
      const path = unir(base, texto(propiedad(elemento, 'path')) ?? '');
      salida.push({ path, load: importDe(propiedad(elemento, 'loadComponent')) });
      recorrer(propiedad(elemento, 'children'), path);
    }
  };

  for (const statement of fuente.statements) {
    if (! ts.isVariableStatement(statement)) continue;
    for (const declaration of statement.declarationList.declarations) {
      if (ts.isIdentifier(declaration.name) && declaration.name.text === 'appRoutes') {
        recorrer(declaration.initializer);
      }
    }
  }

  return salida;
}

function plantillaDe(importacion: string): string {
  const archivo = resolve(dirname(RUTA_APP), `${importacion}.ts`);
  const fuente = readFileSync(archivo, 'utf8');
  const inline = /template:\s*`([\s\S]*?)`/.exec(fuente)?.[1];
  if (inline !== undefined) return inline;

  const templateUrl = /templateUrl:\s*'([^']+)'/.exec(fuente)?.[1];
  if (templateUrl === undefined) {
    throw new Error(`No se encontró plantilla para ${importacion}`);
  }

  return readFileSync(resolve(dirname(archivo), templateUrl), 'utf8');
}

function paresDeRegistro(rutas: RutaFuente[]): Map<string, { nuevo: RutaFuente; detalle: RutaFuente }> {
  const pares = new Map<string, { nuevo: RutaFuente; detalle: RutaFuente }>();
  const regs = /(^|\/)(nuevo|nueva|crear|emitir)$/;

  for (const ruta of rutas) {
    if (ruta.load === null || ! regs.test(ruta.path)) continue;
    const base = ruta.path.replace(/\/(nuevo|nueva|crear|emitir)$/, '');
    if (base === '' || base in EXCEPCIONES) continue;
    const detalle = rutas.find((otra) => otra.path === `${base}/:id` && otra.load !== null);
    if (detalle === undefined) continue;
    pares.set(base, { nuevo: ruta, detalle });
  }

  return pares;
}

describe('arquitectura de registros (UI-20)', () => {
  const rutas = rutasFuente();
  const pares = paresDeRegistro(rutas);

  it('las pantallas migradas usan el mismo componente y <ui-registro> en nuevo y :id', () => {
    for (const base of MIGRADAS) {
      const par = pares.get(base);
      expect(par, `${base} debe conservar /nuevo y /:id`).toBeDefined();
      if (par === undefined) continue;

      expect(par.nuevo.load, `${base}/nuevo y ${base}/:id usan el mismo componente`).toBe(par.detalle.load);
      expect(plantillaDe(par.nuevo.load as string)).toContain('<ui-registro');
      expect(plantillaDe(par.detalle.load as string)).toContain('<ui-registro');
    }
  });

  it('las pantallas pendientes todavía no usan ui-registro y existen en rutas', () => {
    for (const base of Object.keys(PENDIENTES)) {
      const par = pares.get(base);
      expect(par, `${base} debe seguir en PENDIENTES o quitarse de la lista`).toBeDefined();
      if (par === undefined) continue;

      expect(plantillaDe(par.nuevo.load as string), `${base} ya usa ui-registro; quítala de PENDIENTES`).not.toContain(
        '<ui-registro',
      );
      expect(plantillaDe(par.detalle.load as string), `${base} ya usa ui-registro; quítala de PENDIENTES`).not.toContain(
        '<ui-registro',
      );
    }
  });

  it('toda pareja /x/nuevo + /x/:id está clasificada como migrada, pendiente o excepción', () => {
    const sinClasificar = [...pares.keys()].filter(
      (base) => ! MIGRADAS.has(base) && ! (base in PENDIENTES) && ! (base in EXCEPCIONES),
    );

    expect(sinClasificar).toEqual([]);
  });

  it('PENDIENTES solo puede bajar: no contiene pantallas ya migradas', () => {
    expect(Object.keys(PENDIENTES).filter((base) => MIGRADAS.has(base))).toEqual([]);
  });
});
