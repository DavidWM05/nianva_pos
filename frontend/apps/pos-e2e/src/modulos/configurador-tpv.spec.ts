import { expect, test, type Page } from '@playwright/test';

import { abrirPantalla, sinErrores, sinViolacionesSerias, vigilarErrores } from '../soporte/humo';
import { iniciarSesion } from '../soporte/sesion';

// UI19-H5-7: configurador del TPV por negocio (Configuración > TPV) y por terminal.
const VENDEDOR = 'vendedor@abarrotes.test';

async function herramientasDeLaSesion(page: Page): Promise<string[]> {
  let herramientas: string[] | null = null;
  await page.route('**/api/v1/sesion', async (route) => {
    const respuesta = await route.fetch();
    const cuerpo: { data: { tpv: { herramientas: string[] } } } = await respuesta.json();
    herramientas = cuerpo.data.tpv.herramientas;
    await route.fulfill({ response: respuesta, json: cuerpo });
  });
  await page.reload();
  await expect.poll(() => herramientas).not.toBeNull();
  await page.unroute('**/api/v1/sesion');
  return herramientas ?? [];
}

test('configurador de negocio: muestra el origen, guarda herramientas y la sesión las toma al recargar', async ({ page }) => {
  test.setTimeout(120000);
  await iniciarSesion(page, VENDEDOR);
  const errores = vigilarErrores(page);
  await abrirPantalla(page, '/configuracion/tpv');

  const herramientas = page.locator('ui-section').filter({ has: page.getByRole('heading', { name: 'Herramientas', exact: true }) });
  await expect(herramientas.getByText(/Origen: /)).toBeVisible();
  const antes = await herramientasDeLaSesion(page);
  expect(antes.length).toBeGreaterThan(0);

  await page.getByRole('button', { name: 'Editar', exact: true }).click();
  const quitar = herramientas.getByRole('button', { name: /^Quitar / }).first();
  const quitada = ((await quitar.getAttribute('aria-label')) ?? '').replace(/^Quitar /, '');
  await quitar.click();
  await page.getByRole('button', { name: 'Guardar', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Configuración guardada.' })).toBeVisible();

  // La configuración efectiva se vuelve a leer de /sesion al recargar.
  expect(await herramientasDeLaSesion(page)).toHaveLength(antes.length - 1);

  // En el negocio no hay herencia que restaurar (eso es de la terminal): se vuelve a agregar.
  await page.getByRole('button', { name: 'Editar', exact: true }).click();
  await herramientas.getByRole('combobox', { name: 'Agregar herramienta' }).selectOption({ label: quitada });
  await page.getByRole('button', { name: 'Guardar', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Configuración guardada.' })).toBeVisible();
  expect([...(await herramientasDeLaSesion(page))].sort()).toEqual([...antes].sort());

  sinErrores(errores, '/configuracion/tpv', ['GET /api/v1/licencia-local -> 404']);
});

// La copia entre terminales la cubren los unitarios: el escenario tiene una sola terminal.
test('configurador de terminal: la pestaña carga al abrirla y, al editar, ofrece restaurar la herencia', async ({ page }) => {
  await iniciarSesion(page, VENDEDOR);
  await abrirPantalla(page, '/terminales');
  await page.getByRole('button', { name: 'Ver', exact: true }).first().click();
  await expect(page).toHaveURL(/\/terminales\/\d+$/);

  await page.getByRole('tab', { name: /Configuración del TPV/ }).click();
  const panel = page.getByRole('tabpanel');
  await expect(panel.getByText(/Origen: /).first()).toBeVisible();
  await panel.getByRole('button', { name: 'Editar', exact: true }).click();
  await expect(panel.getByRole('button', { name: 'Restaurar toda la herencia' })).toBeVisible();
});

for (const tema of ['claro', 'oscuro'] as const) {
  test(`axe en el configurador del TPV en tema ${tema} a 1280 y 390 px`, async ({ page }) => {
    await page.addInitScript((valor) => localStorage.setItem('nv-tema', valor), tema);
    await iniciarSesion(page, VENDEDOR);
    await abrirPantalla(page, '/configuracion/tpv');
    await expect(page.getByRole('heading', { name: 'Herramientas', exact: true })).toBeVisible();
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await sinViolacionesSerias(page);
    }
  });
}
