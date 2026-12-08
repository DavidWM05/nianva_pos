import { expect, test, type Page } from '@playwright/test';

import { asegurarCajaAbierta } from '../soporte/api';
import { codigoTotp, secretoDosFactor } from '../soporte/backend';
import { abrirPantalla } from '../soporte/humo';
import { abrirProductoPorNombre } from '../soporte/producto-en-inventario';
import { PASSWORD } from '../soporte/sesion';

// D5: el admin del escenario configura las etiquetas de báscula (configuracion.editar) y vende
// (ventas.crear); entra con 2FA. «Arroz a granel» se vende por kg en el escenario de abarrotes.
const ADMIN = 'admin@abarrotes.test';
const API = 'http://127.0.0.1:' + (process.env['POS_E2E_BACKEND_PORT'] ?? '8100') + '/api/v1';
const PLU = '4321';

async function entrarConDosFactor(page: Page, correo: string): Promise<void> {
  await page.goto('/login');
  await page.locator('#correo').fill(correo);
  await page.locator('#password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await expect(page).toHaveURL(/\/two-factor\/verify/);
  await page.getByLabel('Código de verificación').fill(codigoTotp(secretoDosFactor(correo)));
  await page.getByRole('button', { name: 'Verificar', exact: true }).click();
  await expect(page.locator('nucleo-pos-layout')).toBeVisible();
}

/** Llama a la API con la sesión y el XSRF del navegador. */
async function llamar(page: Page, metodo: 'GET' | 'PUT', ruta: string, datos?: Record<string, unknown>): Promise<{ status: number; data: Record<string, unknown> }> {
  return page.evaluate(async ({ url, metodo, datos }) => {
    const coincidencia = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]+)/);
    const token = coincidencia ? decodeURIComponent(coincidencia[1]) : '';
    const respuesta = await fetch(url, {
      method: metodo,
      credentials: 'include',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-XSRF-TOKEN': token },
      ...(datos === undefined ? {} : { body: JSON.stringify(datos) }),
    });
    const cuerpo = await respuesta.json();

    return { status: respuesta.status, data: cuerpo.data };
  }, { url: API + ruta, metodo, datos });
}

/** EAN-13 con su dígito verificador. */
function ean(doce: string): string {
  const suma = [...doce].reduce((total, digito, i) => total + Number(digito) * (i % 2 === 0 ? 1 : 3), 0);

  return doce + ((10 - (suma % 10)) % 10);
}

test('configura las etiquetas de báscula, las prueba y escanea una en el TPV con su peso', async ({ page }) => {
  test.setTimeout(120000);
  await entrarConDosFactor(page, ADMIN);
  // Arroz a granel con su PLU; el PUT es idempotente entre corridas.
  await abrirProductoPorNombre(page, 'Arroz a granel');
  const productoId = new URL(page.url()).pathname.split('/').pop();
  const producto = await llamar(page, 'GET', '/productos/' + productoId);
  const variante = (producto.data['variantes'] as { id: number }[])[0];
  expect((await llamar(page, 'PUT', '/producto-variantes/' + variante.id, { plu: PLU })).status).toBe(200);

  const etiqueta = ean('21' + PLU.padStart(5, '0') + '01250');
  try {
    await abrirPantalla(page, '/configuracion');
    const activo = page.getByLabel('Leer etiquetas de báscula en el TPV');
    if (!(await activo.isChecked())) await activo.check();
    await page.locator('nucleo-configuracion-form').getByRole('button', { name: 'Guardar configuración' }).click();
    await expect(page.getByText(/Configuración (guardada|actualizada)/)).toBeVisible();

    await page.getByLabel('Probar una etiqueta').fill(etiqueta);
    await page.getByRole('button', { name: 'Probar', exact: true }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Etiqueta de báscula' })).toContainText('Arroz a granel, cantidad 1.25');

    await asegurarCajaAbierta(page);
    await abrirPantalla(page, '/tpv/venta');
    const escaner = page.locator('nucleo-buscador-linea-producto').getByLabel('Código de barras', { exact: true });
    await escaner.fill(etiqueta);
    await escaner.press('Enter');
    const linea = page.getByRole('row').filter({ hasText: 'Arroz a granel' }).or(page.getByRole('heading', { name: /L.nea .*Arroz a granel/ })).first();
    await expect(linea).toBeVisible();
    // La cantidad vive en un campo editable: se lee su valor, no el texto de la venta.
    await expect(page.getByRole('spinbutton', { name: 'Cantidad de Arroz a granel' })).toHaveValue('1.25');
  } finally {
    // Otras pruebas escanean códigos de 13 dígitos: se deja el peso variable como estaba.
    const actual = await llamar(page, 'GET', '/configuracion');
    await llamar(page, 'PUT', '/configuracion', { ...actual.data, peso_variable_activo: false });
  }
});
